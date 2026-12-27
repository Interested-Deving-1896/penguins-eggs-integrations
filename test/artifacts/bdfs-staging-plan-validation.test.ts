import { strict as assert } from 'node:assert'
import path from 'node:path'
import { describe, it } from 'mocha'
import { validateBdfsArtifactStagingPlan } from '../../src/artifacts/bdfs-staging-plan-validation.js'
import type { BdfsArtifactStagingPlan } from '../../src/artifacts/bdfs-staging-plan.js'

const stagingDirectory = path.resolve('/tmp/eggs-stage/run-123')
const digest = 'a'.repeat(64)

function validPlan(): BdfsArtifactStagingPlan {
  return {
    schemaVersion: '1.0.0',
    runId: 'run-123',
    workspaceName: 'eggs-run-123',
    stagingDirectory,
    backend: 'overlay',
    executable: 'bdfs',
    steps: [
      { type: 'create-staging-directory', path: stagingDirectory },
      {
        type: 'copy-and-verify',
        sourcePath: '/producer/output/system.iso',
        destinationPath: path.join(stagingDirectory, 'artifact-0001-aaaaaaaaaaaa'),
        expectedSizeBytes: 42,
        expectedSha256: digest,
      },
      {
        type: 'create-overlay-workspace',
        argv: ['dev', 'create', '--name', 'eggs-run-123', '--source', stagingDirectory, '--backend', 'overlay'],
      },
    ],
    preconditions: ['Operator approval is required before any operation.'],
    requiresExplicitExecution: true,
    requiresPrivilegedOperations: true,
  }
}

describe('BDFS staging plan structural audit', () => {
  it('accepts a correctly ordered, non-executing plan', () => {
    const result = validateBdfsArtifactStagingPlan(validPlan())
    assert.equal(result.valid, true)
    assert.deepEqual(result.errors, [])
  })

  it('rejects a destination outside the staging directory', () => {
    const plan = validPlan()
    const copy = plan.steps[1]
    assert.equal(copy.type, 'copy-and-verify')
    if (copy.type === 'copy-and-verify') copy.destinationPath = '/tmp/escape.iso'
    const result = validateBdfsArtifactStagingPlan(plan)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('destinationPath must be a child')))
  })

  it('rejects non-canonical source and destination paths', () => {
    const sourcePlan = validPlan()
    const sourceCopy = sourcePlan.steps[1]
    assert.equal(sourceCopy.type, 'copy-and-verify')
    if (sourceCopy.type === 'copy-and-verify') {
      sourceCopy.sourcePath = '/producer/output/../output/system.iso'
    }
    const sourceResult = validateBdfsArtifactStagingPlan(sourcePlan)
    assert.equal(sourceResult.valid, false)
    assert.ok(sourceResult.errors.some(error => error.includes('sourcePath must be absolute and canonical')))

    const destinationPlan = validPlan()
    const destinationCopy = destinationPlan.steps[1]
    assert.equal(destinationCopy.type, 'copy-and-verify')
    if (destinationCopy.type === 'copy-and-verify') {
      destinationCopy.destinationPath = path.join(stagingDirectory, 'nested', '..', 'artifact.iso')
    }
    const destinationResult = validateBdfsArtifactStagingPlan(destinationPlan)
    assert.equal(destinationResult.valid, false)
    assert.ok(destinationResult.errors.some(error => error.includes('destinationPath must be absolute and canonical')))
  })

  it('rejects shell-like or altered BDFS arguments', () => {
    const plan = validPlan()
    const last = plan.steps[2]
    assert.equal(last.type, 'create-overlay-workspace')
    if (last.type === 'create-overlay-workspace') {
      last.argv = ['dev', 'create', '--name', 'eggs-run-123; touch /tmp/pwned',
        '--source', stagingDirectory, '--backend', 'overlay']
    }
    const result = validateBdfsArtifactStagingPlan(plan)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('fixed BDFS argv')))
  })

  it('rejects missing explicit and privileged-operation gates', () => {
    const plan = { ...validPlan(), requiresExplicitExecution: false }
    const result = validateBdfsArtifactStagingPlan(plan)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('explicit execution approval')))
  })

  it('rejects malformed input without throwing', () => {
    const result = validateBdfsArtifactStagingPlan(null)
    assert.equal(result.valid, false)
    assert.deepEqual(result.errors, ['plan must be an object'])
  })
})
