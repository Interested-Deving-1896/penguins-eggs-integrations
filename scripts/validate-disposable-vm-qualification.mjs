import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const schema = JSON.parse(await readFile('schemas/disposable-vm-qualification.schema.json', 'utf8'))
const fixture = JSON.parse(await readFile('fixtures/gme/runtime/disposable-vm-qualification.json', 'utf8'))

// Narrow fail-closed validator for the schema subset used here. This is not a
// general-purpose JSON Schema implementation.
const supported = new Set(['$schema', 'title', 'description', 'type', 'additionalProperties', 'required', 'properties', 'const', 'enum', 'minLength', 'pattern', 'minimum', 'items', 'uniqueItems'])
function validate(value, rule, path = '$') {
  const errors = []
  for (const key of Object.keys(rule)) if (!supported.has(key)) errors.push(`${path}: unsupported keyword ${key}`)
  if (rule.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [`${path}: expected object`]
    for (const key of rule.required ?? []) if (!Object.hasOwn(value, key)) errors.push(`${path}: missing ${key}`)
    for (const key of Object.keys(value)) {
      if (rule.additionalProperties === false && !Object.hasOwn(rule.properties ?? {}, key)) errors.push(`${path}/${key}: unexpected property`)
    }
    for (const [key, child] of Object.entries(rule.properties ?? {})) {
      if (Object.hasOwn(value, key)) errors.push(...validate(value[key], child, `${path}/${key}`))
    }
  } else if (rule.type === 'string') {
    if (typeof value !== 'string') return [`${path}: expected string`]
    if (rule.minLength !== undefined && [...value].length < rule.minLength) errors.push(`${path}: too short`)
    if (rule.pattern && !(new RegExp(rule.pattern)).test(value)) errors.push(`${path}: pattern mismatch`)
  } else if (rule.type === 'integer') {
    if (!Number.isInteger(value)) return [`${path}: expected integer`]
    if (rule.minimum !== undefined && value < rule.minimum) errors.push(`${path}: below minimum`)
  } else if (rule.type === 'array') {
    if (!Array.isArray(value)) return [`${path}: expected array`]
    if (rule.uniqueItems && new Set(value.map(x => JSON.stringify(x))).size !== value.length) errors.push(`${path}: duplicate items`)
    if (rule.items) value.forEach((item, i) => errors.push(...validate(item, rule.items, `${path}/${i}`)))
  } else if (rule.type !== undefined) errors.push(`${path}: unsupported type ${rule.type}`)
  if (Object.hasOwn(rule, 'const') && value !== rule.const) errors.push(`${path}: expected constant`)
  if (rule.enum && !rule.enum.includes(value)) errors.push(`${path}: value outside enum`)
  return errors
}
function validateRecord(value) {
  const errors = validate(value, schema)
  if (value?.status === 'qualified') {
    if (value.runner?.vmBoundary !== 'hardware-virtualized') errors.push('qualified status requires a verified hardware VM boundary')
    if (value.lifecycle?.teardownAttestation !== 'required') errors.push('qualified status requires teardown attestation')
    for (const key of ['imageProvenance', 'isolationTest', 'networkTest', 'resourceLimitTest', 'teardownTest']) {
      const expected = key === 'imageProvenance' ? 'verified' : 'passed'
      if (value.evidence?.[key] !== expected) errors.push(`qualified status requires ${key}=${expected}`)
    }
  }
  return errors
}
function expectValid(value, label) {
  const errors = validateRecord(value)
  assert.deepEqual(errors, [], `${label}: ${errors.join('; ')}`)
}
function expectInvalid(value, label) {
  assert.ok(validateRecord(value).length > 0, `${label} must fail closed`)
}
expectValid(fixture, 'unqualified fixture shape')
for (const [label, mutate] of [
  ['shared host filesystem', x => { x.isolation.hostFilesystemShared = true }],
  ['host mounts', x => { x.isolation.hostMountsAllowed = true }],
  ['network default allow', x => { x.network.defaultPolicy = 'allow' }],
  ['metadata endpoint access', x => { x.network.metadataEndpointBlocked = false }],
  ['credential forwarding', x => { x.network.credentialForwarding = true }],
  ['repository secrets', x => { x.secrets.repositorySecretsAvailable = true }],
  ['privileged operations', x => { x.executionPolicy.privilegedOperations = 'enabled' }],
  ['BDFS execution', x => { x.executionPolicy.bdfsOperations = 'enabled' }],
  ['product build activation', x => { x.executionPolicy.productBuilds = 'enabled' }],
  ['invalid teardown attestation state', x => { x.lifecycle.teardownAttestation = 'absent' }],
  ['unbounded runtime', x => { x.resources.maxRuntimeMinutes = 0 }],
]) {
  const candidate = structuredClone(fixture)
  mutate(candidate)
  expectInvalid(candidate, label)
}
const falselyQualified = structuredClone(fixture)
falselyQualified.status = 'qualified'
falselyQualified.runner.vmBoundary = 'hardware-virtualized'
expectInvalid(falselyQualified, 'qualified status without external evidence')
const fullyQualified = structuredClone(falselyQualified)
fullyQualified.evidence = { imageProvenance: 'verified', isolationTest: 'passed', networkTest: 'passed', resourceLimitTest: 'passed', teardownTest: 'passed', observedAt: '2026-12-30T00:00:00Z' }
expectValid(fullyQualified, 'qualification record with complete evidence')
assert.equal(fixture.status, 'not-qualified')
assert.equal(fixture.runner.vmBoundary, 'unverified')
assert.equal(fixture.evidence.teardownTest, 'missing')
console.log('Disposable VM qualification contract passed (fixture + 11 fail-closed negative cases).')
