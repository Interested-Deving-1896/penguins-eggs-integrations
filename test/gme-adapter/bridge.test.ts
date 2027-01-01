import { strict as assert } from 'node:assert'
import { describe, it } from 'mocha'
import { toGmePlannerDescriptor, type GmeAdapterDescriptor } from '../../src/gme-adapter/index.js'

const descriptor: GmeAdapterDescriptor = {
  schemaVersion: '1.0.0', id: 'wardrobe.config', domain: 'config-management',
  maturity: 'experimental', owner: 'penguins-eggs', license: 'MIT',
  sourceGenerations: ['legacy'], targetGenerations: ['modern'], directions: ['forward', 'backport'],
  capabilities: [
    { id: 'wardrobe.read', equivalence: 'equivalent', notes: 'Configuration read' },
    { id: 'wardrobe.mount', equivalence: 'unavailable' },
  ],
  compatibility: { coreApi: '^1', sourceSchema: 'legacy@1', targetSchema: 'modern@2' },
  dependencies: [
    { name: 'git', kind: 'runtime', required: true },
    { name: 'optional-tool', kind: 'build', required: false },
  ],
  safety: { discovery: 'metadata-only', execution: 'never', sideEffects: [], dryRun: true, rollback: 'supported' },
  evidence: { tests: [], fixtures: [] },
}

describe('GME descriptor-to-planner bridge', () => {
  it('maps directions, required dependencies and explicit host facts deterministically', () => {
    const first = toGmePlannerDescriptor(descriptor, { adapterVersion: '2.1.0', idempotent: true })
    const second = toGmePlannerDescriptor(descriptor, { adapterVersion: '2.1.0', idempotent: true })
    assert.deepEqual(first, second)
    assert.deepEqual(first.descriptor.directions, ['legacy-to-modern', 'modern-to-legacy'])
    assert.deepEqual(first.descriptor.capabilities[0].requires, ['git'])
    assert.equal(first.descriptor.version, '2.1.0')
    assert.equal(first.descriptor.idempotent, true)
    assert.equal(first.descriptor.sideEffects, 'read-only')
  })

  it('maps side effects conservatively and never enables execution', () => {
    const result = toGmePlannerDescriptor({
      ...descriptor,
      safety: { ...descriptor.safety, sideEffects: ['filesystem-write', 'network'], execution: 'explicit', rollback: 'compensation-only' },
    }, { adapterVersion: '1.0.0', idempotent: false })
    assert.equal(result.descriptor.sideEffects, 'external-write')
    assert.equal(result.descriptor.dryRun, true)
    assert.ok(result.warnings.some(warning => warning.includes('does not grant')))
    assert.ok(result.warnings.some(warning => warning.includes('Rollback is not fully supported')))
  })

  it('downgrades capabilities when transformations report semantic loss', () => {
    const result = toGmePlannerDescriptor({
      ...descriptor,
      transformations: [{ id: 'convert', from: 'old', to: 'new', semanticLoss: 'unknown' }],
    }, { adapterVersion: '1.0.0', idempotent: true })
    assert.equal(result.descriptor.capabilities[0].semanticLevel, 'partial')
    assert.equal(result.descriptor.capabilities[1].semanticLevel, 'unavailable')
    assert.equal(result.warnings.length, 1)
  })

  it('rejects invalid metadata and missing host-owned facts rather than guessing', () => {
    assert.throws(() => toGmePlannerDescriptor({ ...descriptor, schemaVersion: '2.0.0' }, { adapterVersion: '1', idempotent: true }), /Invalid GME adapter descriptor/)
    assert.throws(() => toGmePlannerDescriptor(descriptor, { adapterVersion: ' ', idempotent: true }), /adapterVersion/)
    assert.throws(() => toGmePlannerDescriptor(descriptor, { adapterVersion: '1.0.0', idempotent: undefined as unknown as boolean }), /idempotent/)
  })

  it('maps privileged and repository effects to the strongest planner classification', () => {
    const privileged = toGmePlannerDescriptor({
      ...descriptor,
      safety: { ...descriptor.safety, sideEffects: ['filesystem-write', 'privileged'] },
    }, { adapterVersion: '1.0.0', idempotent: false })
    assert.equal(privileged.descriptor.sideEffects, 'system-mutation')
    const repository = toGmePlannerDescriptor({
      ...descriptor,
      safety: { ...descriptor.safety, sideEffects: ['repository-write'] },
    }, { adapterVersion: '1.0.0', idempotent: false })
    assert.equal(repository.descriptor.sideEffects, 'external-write')
  })
})
