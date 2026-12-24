import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'mocha'
import { buildProducerBdfsStagingPlan } from '../../src/artifacts/producer-bdfs-staging-plan.js'

async function withTempDir(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(path.join(tmpdir(), 'producer-bdfs-plan-'))
  try { await run(root) } finally { await rm(root, { recursive: true, force: true }) }
}

describe('producer-to-BDFS staging plan composition', () => {
  it('verifies producer outputs and returns a non-executing BDFS plan', async () => withTempDir(async root => {
    const output = path.join(root, 'output')
    const stagingRoot = path.join(root, 'staging')
    const { mkdir } = await import('node:fs/promises')
    await mkdir(output)
    const file = path.join(output, 'system.iso')
    const bytes = Buffer.from('synthetic image bytes')
    await writeFile(file, bytes)
    const digest = createHash('sha256').update(bytes).digest('hex')
    const result = {
      schemaVersion: '1.0.0',
      requestId: 'request-42',
      runId: 'producer-run-42',
      producer: 'penguins-eggs-cli',
      terminalStatus: 'succeeded',
      process: {
        exitCode: 0,
        startedAt: '2026-12-24T10:00:00.000Z',
        completedAt: '2026-12-24T10:01:00.000Z',
      },
      postProcessingStatus: 'completed',
      artifacts: [{
        kind: 'iso',
        path: file,
        producer: 'penguins-eggs-cli',
        verification: 'pending-verification',
        sizeBytes: bytes.length,
        sha256: digest,
      }],
      optionalSteps: [],
      warnings: [],
    }

    const outputPlan = await buildProducerBdfsStagingPlan({
      result,
      allowedRoots: [output],
      maxArtifactBytes: 1024,
      stagingRoot,
      workspaceName: 'eggs-run-42',
    })

    assert.equal(outputPlan.manifest.runId, 'producer-run-42')
    assert.equal(outputPlan.manifest.artifacts[0].sha256, digest)
    assert.equal(outputPlan.plan.runId, 'producer-run-42')
    assert.equal(outputPlan.plan.workspaceName, 'eggs-run-42')
    assert.equal(outputPlan.plan.requiresExplicitExecution, true)
    assert.equal(outputPlan.plan.requiresPrivilegedOperations, true)
    assert.equal(outputPlan.plan.steps[1].type, 'copy-and-verify')
    assert.equal(outputPlan.plan.steps[2].type, 'create-overlay-workspace')
  }))

  it('rejects invalid producer evidence before returning any BDFS plan', async () => withTempDir(async root => {
    const output = path.join(root, 'output')
    const { mkdir } = await import('node:fs/promises')
    await mkdir(output)
    const result = {
      schemaVersion: '1.0.0',
      requestId: 'request-43',
      runId: 'producer-run-43',
      producer: 'penguins-eggs-cli',
      terminalStatus: 'succeeded',
      process: {
        exitCode: 0,
        startedAt: '2026-12-24T10:00:00.000Z',
        completedAt: '2026-12-24T10:01:00.000Z',
      },
      postProcessingStatus: 'completed',
      artifacts: [],
      optionalSteps: [],
      warnings: [],
    }
    await assert.rejects(buildProducerBdfsStagingPlan({
      result,
      allowedRoots: [output],
      maxArtifactBytes: 1024,
      stagingRoot: path.join(root, 'staging'),
      workspaceName: 'eggs-run-43',
    }), /At least one verified artifact/)
  }))
})
