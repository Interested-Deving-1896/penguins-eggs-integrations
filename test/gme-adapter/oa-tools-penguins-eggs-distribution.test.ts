import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import { load } from 'js-yaml'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from '../../src/gme-adapter/index.js'

const readYaml = (path: string): unknown => load(readFileSync(path, 'utf8'))
const descriptor = JSON.parse(readFileSync('schemas/adapters/oa-tools-penguins-eggs-distribution.json', 'utf8'))

describe('oa-tools to penguins-eggs distribution inventory', () => {
  it('validates its metadata-only, non-executable registration descriptor', () => {
    const result = validateGmeAdapterDescriptor(descriptor)
    assert.deepEqual(result, { valid: true, errors: [] })
    const planner = toGmePlannerDescriptor(descriptor, { adapterVersion: '0.1.0', idempotent: true })
    assert.equal(planner.descriptor.sideEffects, 'read-only')
    assert.equal(planner.descriptor.dryRun, true)
    assert.equal(planner.descriptor.capabilities.find(c => c.id === 'distribution.identity-resolution')?.semanticLevel, 'partial')
    assert.equal(planner.descriptor.capabilities.find(c => c.id === 'remaster.execution-plan')?.semanticLevel, 'unavailable')
  })

  it('parses the source BrainIndex and preserves its distro-to-template mapping', () => {
    const source = readYaml('fixtures/gme/oa-tools/brain-index.yaml') as {
      distributions: Array<{ id: string; like: string[]; file: string }>
    }
    assert.deepEqual(source.distributions.map(({ id, file }) => [id, file]), [
      ['debian', 'debian.bash.tmpl'],
      ['arch', 'arch.bash.tmpl'],
      ['manjaro', 'manjaro.bash.tmpl'],
      ['fedora', 'fedora.bash.tmpl'],
    ])
    assert.ok(source.distributions.find(item => item.id === 'debian')?.like.includes('ubuntu'))
  })

  it('parses the target derivative registry without inventing a one-to-one mapping', () => {
    const target = readYaml('fixtures/gme/penguins-eggs/derivatives.yaml') as Array<{
      id: string; distroLike: string; family: string; ids: string[]
    }>
    const noble = target.find(item => item.id === 'noble')
    assert.equal(noble?.distroLike, 'Ubuntu')
    assert.equal(noble?.family, 'debian')
    assert.ok(noble?.ids.includes('resolute'))
    assert.equal(target.find(item => item.id === 'rolling')?.family, 'archlinux')
    assert.ok(!('file' in (noble ?? {})))
  })

  it('keeps execution-plan translation explicitly unavailable', () => {
    const execution = descriptor.capabilities.find((item: { id: string }) => item.id === 'remaster.execution-plan')
    assert.equal(execution?.equivalence, 'unavailable')
    assert.equal(descriptor.safety.execution, 'never')
    assert.deepEqual(descriptor.safety.sideEffects, [])
  })
})
