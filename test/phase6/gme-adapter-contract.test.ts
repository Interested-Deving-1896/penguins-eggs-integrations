import { expect } from 'chai'
import { validateGmeAdapterDescriptor, type GmeAdapterDescriptor } from '../../src/gme-adapter/index.js'

const validDescriptor: GmeAdapterDescriptor = {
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
  it('accepts a complete descriptor without loading adapter code', () => {
    expect(validateGmeAdapterDescriptor(validDescriptor)).to.deep.equal({ valid: true, errors: [] })
  })
  it('rejects non-object input', () => {
    expect(validateGmeAdapterDescriptor(null).errors).to.deep.equal(['descriptor must be an object'])
  })
  it('rejects unknown schema versions and missing safety boundaries', () => {
    const invalid = { ...validDescriptor, schemaVersion: '2.0.0', safety: { execution: 'automatic' } }
    const result = validateGmeAdapterDescriptor(invalid)
    expect(result.valid).to.be.false
    expect(result.errors).to.include('schemaVersion must be 1.0.0')
    expect(result.errors).to.include('safety must declare metadata-only discovery, execution, sideEffects, dryRun, and rollback')
  })
  it('rejects unsupported migration directions', () => {
    const invalid = { ...validDescriptor, directions: ['reverse'] }
    expect(validateGmeAdapterDescriptor(invalid).errors).to.include('directions must contain forward and/or backport')
  })
  it('rejects capability declarations without semantic equivalence', () => {
    const invalid = { ...validDescriptor, capabilities: [{ id: 'wardrobe.read', equivalence: 'best-effort' }] }
    expect(validateGmeAdapterDescriptor(invalid).errors).to.include('capabilities must contain valid capability IDs and equivalence levels')
  })
  it('requires explicit evidence arrays', () => {
    const invalid = { ...validDescriptor, evidence: { tests: [] } }
    expect(validateGmeAdapterDescriptor(invalid).errors).to.include('evidence must include tests and fixtures arrays')
  })
})
