import { strict as assert } from 'node:assert'
import { describe, it } from 'mocha'
import { createMigrationPlan, discoverAdapters, validateAdapterDescriptor, type AdapterDescriptor, type MigrationRequest } from '../../src/gme/index.js'
const adapter: AdapterDescriptor = {
  schemaVersion: '1', id: 'wardrobe.config', version: '1.2.0', domain: 'config-management',
  sourceGenerations: ['legacy'], targetGenerations: ['modern'], directions: ['legacy-to-modern'],
  capabilities: [
    { id: 'wardrobe.read', semanticLevel: 'equivalent' },
    { id: 'wardrobe.merge', semanticLevel: 'partial', requires: ['git'] },
    { id: 'wardrobe.mount', semanticLevel: 'unavailable' },
  ],
  dryRun: true, idempotent: true, sideEffects: 'read-only',
}
const request: MigrationRequest = {
  source: { id: 'legacy', version: '10', revision: 'abc123' },
  target: { id: 'modern', version: '11', revision: 'def456' },
  direction: 'legacy-to-modern', requestedCapabilities: ['wardrobe.read'],
}
describe('GME read-only planner', () => {
  it('validates and discovers compatible descriptors', () => {
    assert.deepEqual(validateAdapterDescriptor(adapter), [])
    assert.deepEqual(discoverAdapters([adapter], request).map(item => item.id), ['wardrobe.config'])
  })
  it('excludes incompatible directions', () => assert.equal(discoverAdapters([adapter], { ...request, direction: 'modern-to-legacy' }).length, 0))
  it('creates a deterministic non-executable plan', () => {
    const a = createMigrationPlan([adapter], request)
    const b = createMigrationPlan([adapter], request)
    assert.equal(a.planId, b.planId); assert.equal(a.status, 'ready-for-review')
    assert.equal(a.executionAllowed, false); assert.equal(a.capabilities[0].disposition, 'portable')
  })
  it('marks missing dependencies and partial semantics for review', () => {
    const p = createMigrationPlan([adapter], { ...request, requestedCapabilities: ['wardrobe.merge'] })
    assert.equal(p.status, 'review-required'); assert.equal(p.capabilities[0].disposition, 'conditional')
    assert.deepEqual(p.capabilities[0].missingDependencies, ['git'])
  })
  it('blocks explicitly unavailable capabilities', () => {
    const p = createMigrationPlan([adapter], { ...request, requestedCapabilities: ['wardrobe.mount'] })
    assert.equal(p.status, 'blocked'); assert.equal(p.capabilities[0].disposition, 'unsupported')
  })
  it('marks absent adapters as manual work', () => {
    const p = createMigrationPlan([], { ...request, requestedCapabilities: ['kernel.customization'] })
    assert.equal(p.capabilities[0].disposition, 'manual'); assert.equal(p.status, 'review-required')
  })
  it('rejects invalid semantic levels in untrusted descriptors', () => {
    const malformed = { ...adapter, capabilities: [{ id: 'bad', semanticLevel: 'guess' }] } as unknown as AdapterDescriptor
    assert.ok(validateAdapterDescriptor(malformed).includes('capability semanticLevel is invalid'))
    assert.equal(discoverAdapters([malformed], request).length, 0)
  })
  it('does not discard a compatible descriptor after an incompatible duplicate id', () => {
    const incompatible = { ...adapter, targetGenerations: ['other'] }
    assert.deepEqual(discoverAdapters([incompatible, adapter], request), [adapter])
  })
  it('keeps distinct adapter versions available for deterministic selection', () => {
    const newer = { ...adapter, version: '2.0.0' }
    assert.equal(discoverAdapters([newer, adapter], request).length, 2)
    const plan = createMigrationPlan([newer, adapter], request)
    assert.equal(plan.capabilities[0].disposition, 'manual')
    assert.match(plan.capabilities[0].explanation, /pin one adapter version/)
  })
  it('rejects empty and duplicate generation identifiers', () => {
    const empty = { ...adapter, sourceGenerations: ['legacy', ' '] }
    const duplicate = { ...adapter, targetGenerations: ['modern', 'modern'] }
    assert.ok(validateAdapterDescriptor(empty).includes('sourceGenerations must contain only non-empty strings'))
    assert.ok(validateAdapterDescriptor(duplicate).includes('targetGenerations must not contain duplicates'))
    assert.equal(discoverAdapters([empty], request).length, 0)
  })
  it('rejects unknown and duplicate migration directions', () => {
    const unknown = { ...adapter, directions: ['legacy-to-modern', 'sideways'] } as unknown as AdapterDescriptor
    const duplicate = { ...adapter, directions: ['legacy-to-modern', 'legacy-to-modern'] } as unknown as AdapterDescriptor
    assert.ok(validateAdapterDescriptor(unknown).includes('directions contains an invalid migration direction'))
    assert.ok(validateAdapterDescriptor(duplicate).includes('directions must not contain duplicates'))
  })
  it('rejects duplicate or blank capability dependencies', () => {
    const duplicate = { ...adapter, capabilities: [{ id: 'wardrobe.read', semanticLevel: 'equivalent' as const, requires: ['git', 'git'] }] }
    const blank = { ...adapter, capabilities: [{ id: 'wardrobe.read', semanticLevel: 'equivalent' as const, requires: [' '] }] }
    assert.ok(validateAdapterDescriptor(duplicate).includes('capability requires must contain unique non-empty dependency strings'))
    assert.ok(validateAdapterDescriptor(blank).includes('capability requires must contain unique non-empty dependency strings'))
  })
  it('rejects identical source and target revisions', () => assert.throws(() => discoverAdapters([adapter], { ...request, target: { ...request.source } }), /must not be the same/))
})
