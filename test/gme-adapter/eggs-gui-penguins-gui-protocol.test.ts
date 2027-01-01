import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from '../../src/gme-adapter/index.js'

const evidence = JSON.parse(readFileSync('fixtures/gme/gui/eggs-gui-penguins-gui-contracts.json', 'utf8'))
const descriptor = JSON.parse(readFileSync('schemas/adapters/eggs-gui-penguins-gui-protocol.json', 'utf8'))

describe('eggs-gui to penguins-gui protocol inventory', () => {
  it('registers a metadata-only, non-executable bridge proposal', () => {
    assert.deepEqual(validateGmeAdapterDescriptor(descriptor), { valid: true, errors: [] })
    const planner = toGmePlannerDescriptor(descriptor, { adapterVersion: '0.1.0', idempotent: true })
    assert.equal(planner.descriptor.sideEffects, 'read-only')
    assert.equal(planner.descriptor.dryRun, true)
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'gui.artifact-result')?.semanticLevel, 'unavailable')
  })

  it('records the distinct transport and request models', () => {
    assert.equal(evidence.source.transport.protocol, 'JSON-RPC 2.0')
    assert.equal(evidence.target.transport.protocol, 'penguins/v1')
    assert.deepEqual(evidence.target.request.required, ['protocol', 'request_id', 'tool', 'operation', 'options'])
    assert.equal(evidence.comparison.wireCompatible, false)
  })

  it('does not claim eggs-gui output notifications satisfy target event correlation', () => {
    assert.equal(evidence.source.progress.sequenceNumber, false)
    assert.equal(evidence.source.progress.runIdentifier, false)
    for (const field of ['run_id', 'sequence', 'timestamp', 'tool_version', 'operation', 'state']) {
      assert.ok(evidence.target.event.required.includes(field))
    }
  })

  it('keeps artifact and privileged configuration mappings unavailable', () => {
    assert.equal(evidence.source.operationResult.artifactManifest, false)
    assert.equal(descriptor.capabilities.find((c: { id: string; equivalence?: string }) => c.id === 'gui.artifact-result')?.equivalence, 'unavailable')
    assert.equal(descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'gui.configuration-mutation')?.equivalence, 'unavailable')
    assert.equal(descriptor.safety.execution, 'never')
    assert.deepEqual(descriptor.safety.sideEffects, [])
  })
})
