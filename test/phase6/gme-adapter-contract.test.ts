import { expect } from 'chai'
import { validateGmeAdapterDescriptor, type GmeAdapterDescriptor } from '../../src/gme-adapter/index.js'
const valid: GmeAdapterDescriptor = {
  schemaVersion: '1.0.0', id: 'wardrobe.gitfs-forward', domain: 'config-management',
  maturity: 'experimental', owner: 'penguins-eggs-integrations', license: 'MIT',
  sourceGenerations: ['legacy'], targetGenerations: ['current'], directions: ['forward'],
  capabilities: [{ id: 'wardrobe.read', equivalence: 'equivalent' }],
  compatibility: { coreApi: '^1.0.0', sourceSchema: 'legacy-wardrobe/v1', targetSchema: 'wardrobe/v2' },
  dependencies: [{ name: 'host-wardrobe-api', kind: 'host-api', required: true }],
  transformations: [{ id: 'wardrobe-name-normalization', from: 'costume.name', to: 'wardrobe.entry.name', semanticLoss: 'documented' }],
  safety: { discovery: 'metadata-only', execution: 'explicit', sideEffects: ['filesystem-write'], dryRun: true, rollback: 'compensation-only' },
  evidence: { tests: ['test/phase6/gme-adapter-contract.test.ts'], fixtures: ['fixtures/gme/wardrobe-forward.json'] }
}
describe('GME adapter descriptor contract', () => {
  it('accepts complete metadata without loading adapter code', () => expect(validateGmeAdapterDescriptor(valid)).to.deep.equal({ valid: true, errors: [] }))
  it('rejects non-object input', () => expect(validateGmeAdapterDescriptor(null).errors).to.deep.equal(['descriptor must be an object']))
  it('rejects unknown versions and incomplete safety declarations', () => {
    const result = validateGmeAdapterDescriptor({ ...valid, schemaVersion: '2.0.0', safety: { execution: 'automatic' } })
    expect(result.valid).to.equal(false); expect(result.errors).to.include('schemaVersion must be 1.0.0')
  })
  it('rejects invalid directions and capability equivalence', () => {
    expect(validateGmeAdapterDescriptor({ ...valid, directions: ['reverse'] }).valid).to.equal(false)
    expect(validateGmeAdapterDescriptor({ ...valid, capabilities: [{ id: 'x', equivalence: 'best-effort' }] }).valid).to.equal(false)
  })
  it('requires evidence arrays', () => expect(validateGmeAdapterDescriptor({ ...valid, evidence: { tests: [] } }).valid).to.equal(false))
})
