import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from '../../src/gme-adapter/index.js'

const evidence = JSON.parse(readFileSync('fixtures/gme/artifacts/penguins-eggs-produce-output.json', 'utf8'))
const descriptor = JSON.parse(readFileSync('schemas/adapters/penguins-eggs-produce-artifact-contract.json', 'utf8'))

describe('penguins-eggs produce artifact contract inventory', () => {
  it('registers a valid metadata-only, non-executable descriptor', () => {
    assert.deepEqual(validateGmeAdapterDescriptor(descriptor), { valid: true, errors: [] })
    const planner = toGmePlannerDescriptor(descriptor, { adapterVersion: '0.1.0', idempotent: true })
    assert.equal(planner.descriptor.sideEffects, 'read-only')
    assert.equal(planner.descriptor.dryRun, true)
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'remaster.iso-artifact-discovery')?.semanticLevel, 'partial')
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'remaster.remote-publication')?.semanticLevel, 'unavailable')
  })

  it('records the product command output and side-effect options without claiming runtime execution', () => {
    assert.equal(evidence.source.command, 'src/commands/produce.ts')
    assert.equal(evidence.source.observedFlags.distrobuilder, 'boolean')
    assert.deepEqual(evidence.source.observedFlags['distrobuilder-type'], ['incus', 'lxc', 'both'])
    assert.equal(evidence.source.observedImplementation.auditPipelineCanGenerateSbom, true)
    assert.equal(evidence.source.observedImplementation.publishIncusIsAnExplicitRemotePublicationPath, true)
    assert.equal(evidence.safety.workflowDispatched, false)
    assert.equal(evidence.safety.publicationPerformed, false)
  })

  it('does not equate process exit status with an artifact manifest', () => {
    assert.deepEqual(evidence.guiContractComparison.eggsGuiProduceResult.observedFields, ['exitCode'])
    assert.equal(evidence.guiContractComparison.eggsGuiProduceResult.artifactManifest, false)
    assert.ok(evidence.guiContractComparison.penguinsGuiResult.requires.includes('artifacts'))
    assert.equal(evidence.comparison.artifactManifestEquivalence, false)
    assert.equal(evidence.comparison.artifactDiscoveryContract, 'not-established')
  })

  it('requires runtime discovery and provenance before a host bridge can claim artifact equivalence', () => {
    const transformation = descriptor.transformations.find((item: { id: string }) => item.id === 'produce-result-to-artifact-manifest')
    assert.equal(transformation.semanticLoss, 'unknown')
    assert.match(transformation.notes, /run correlation/)
    assert.match(transformation.notes, /SHA-256/)
    assert.equal(descriptor.safety.execution, 'never')
    assert.deepEqual(descriptor.safety.sideEffects, [])
  })
})
