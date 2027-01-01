import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from '../../src/gme-adapter/index.js'

const evidence = JSON.parse(readFileSync('fixtures/gme/packaging/oa-tools-penguins-eggs-package-pipeline.json', 'utf8'))
const descriptor = JSON.parse(readFileSync('schemas/adapters/oa-tools-penguins-eggs-package-pipeline.json', 'utf8'))

describe('oa-tools to penguins-eggs package pipeline inventory', () => {
  it('registers a valid metadata-only and non-executable proposal', () => {
    assert.deepEqual(validateGmeAdapterDescriptor(descriptor), { valid: true, errors: [] })
    const planner = toGmePlannerDescriptor(descriptor, { adapterVersion: '0.1.0', idempotent: true })
    assert.equal(planner.descriptor.sideEffects, 'read-only')
    assert.equal(planner.descriptor.dryRun, true)
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'distribution.package-build')?.semanticLevel, 'unavailable')
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'distribution.repository-index')?.semanticLevel, 'unavailable')
  })

  it('does not mistake shared repository automation for package parity', () => {
    assert.equal(evidence.source.observedTree.dedicatedPackageWorkflow, false)
    assert.equal(evidence.source.observedTree.packagingDirectory, false)
    assert.ok(evidence.source.observedTree.sharedAutomationPaths.includes('scripts/mirror-rpm.sh'))
    assert.equal(evidence.comparison.sharedAutomationIsProductParity, false)
    assert.equal(evidence.comparison.packageBuildEquivalent, false)
    assert.equal(evidence.comparison.repositoryIndexEquivalent, false)
  })

  it('records target build families, artifacts, and signing inputs without secret values', () => {
    assert.equal(evidence.target.packageBuild.trigger, 'workflow_dispatch')
    assert.deepEqual(evidence.target.packageBuild.observedBuildFamilies, ['alpine', 'arch', 'debian'])
    assert.equal(evidence.target.packageBuild.artifactUpload, true)
    assert.ok(evidence.target.packageBuild.signingInputs.includes('GPG_SIGNING_KEY'))
    assert.equal(JSON.stringify(evidence).includes('BEGIN PGP PRIVATE KEY'), false)
  })

  it('marks remote repository reindexing as a distinct mutating lifecycle', () => {
    assert.equal(evidence.target.repositoryIndex.remoteHostAccess, 'ssh-action')
    assert.equal(evidence.target.repositoryIndex.mutatesRemoteRepository, true)
    assert.equal(descriptor.capabilities.find((c: { id: string; equivalence: string }) => c.id === 'distribution.repository-index')?.equivalence, 'unavailable')
    assert.equal(descriptor.safety.execution, 'never')
    assert.deepEqual(descriptor.safety.sideEffects, [])
  })
})
