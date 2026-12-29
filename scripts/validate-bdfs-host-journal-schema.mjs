import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const schema = JSON.parse(await readFile('schemas/bdfs-host-execution-journal.schema.json', 'utf8'))
const fixture = JSON.parse(await readFile('fixtures/gme/artifacts/bdfs-host-execution-journal.json', 'utf8'))

// Deliberately narrow validator for the exact keyword subset used by this
// journal schema. Unknown keywords fail closed; this is not a general-purpose
// JSON Schema 2020-12 implementation.
const supported = new Set([
  '$schema', 'title', 'description', 'type', 'additionalProperties',
  'required', 'properties', 'const', 'enum', 'minLength', 'pattern',
  'minimum', 'format', 'items', 'uniqueItems',
])

function validate(value, rule, pointer = '$') {
  const errors = []
  for (const keyword of Object.keys(rule)) {
    if (!supported.has(keyword)) errors.push(`${pointer}: unsupported schema keyword ${keyword}`)
  }
  if (rule.type === 'object') {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return [`${pointer}: expected object`]
    }
    for (const key of rule.required ?? []) {
      if (!Object.hasOwn(value, key)) errors.push(`${pointer}: missing required property ${key}`)
    }
    for (const key of Object.keys(value)) {
      if (rule.additionalProperties === false && !Object.hasOwn(rule.properties ?? {}, key)) {
        errors.push(`${pointer}/${key}: additional property is not allowed`)
      }
    }
    for (const [key, childRule] of Object.entries(rule.properties ?? {})) {
      if (Object.hasOwn(value, key)) errors.push(...validate(value[key], childRule, `${pointer}/${key}`))
    }
  } else if (rule.type === 'string') {
    if (typeof value !== 'string') return [`${pointer}: expected string`]
    if (rule.minLength !== undefined && [...value].length < rule.minLength) errors.push(`${pointer}: string is shorter than minLength`)
    if (rule.pattern !== undefined && !(new RegExp(rule.pattern)).test(value)) errors.push(`${pointer}: string does not match pattern`)
    if (rule.format === 'date-time') {
      const match = /^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2}):(\\d{2})(?:\\.\\d+)?(Z|([+-])(\\d{2}):(\\d{2}))$/.exec(value)
      if (!match || !Number.isFinite(Date.parse(value))) {
        errors.push(`${pointer}: expected RFC 3339 date-time`)
      } else {
        const [, yearText, monthText, dayText, hourText, minuteText, secondText, , , offsetHourText, offsetMinuteText] = match
        const year = Number(yearText), month = Number(monthText), day = Number(dayText)
        const hour = Number(hourText), minute = Number(minuteText), second = Number(secondText)
        const calendar = new Date(Date.UTC(year, month - 1, day))
        const validDate = calendar.getUTCFullYear() === year && calendar.getUTCMonth() === month - 1 && calendar.getUTCDate() === day
        const validTime = hour <= 23 && minute <= 59 && second <= 59
        const validOffset = offsetHourText === undefined ||
          (Number(offsetHourText) <= 23 && Number(offsetMinuteText) <= 59)
        if (!validDate || !validTime || !validOffset) errors.push(`${pointer}: expected valid RFC 3339 calendar date, time, and offset`)
      }
    }
  } else if (rule.type === 'integer') {
    if (!Number.isInteger(value)) return [`${pointer}: expected integer`]
    if (rule.minimum !== undefined && value < rule.minimum) errors.push(`${pointer}: integer is below minimum`)
  } else if (rule.type === 'array') {
    if (!Array.isArray(value)) return [`${pointer}: expected array`]
    if (rule.uniqueItems) {
      const serialized = value.map(item => JSON.stringify(item))
      if (new Set(serialized).size !== serialized.length) errors.push(`${pointer}: array items must be unique`)
    }
    if (rule.items) value.forEach((item, index) => errors.push(...validate(item, rule.items, `${pointer}/${index}`)))
  } else if (rule.type !== undefined) {
    errors.push(`${pointer}: unsupported type ${rule.type}`)
  }
  if (Object.hasOwn(rule, 'const') && value !== rule.const) errors.push(`${pointer}: value does not match const`)
  if (rule.enum && !rule.enum.some(candidate => candidate === value)) errors.push(`${pointer}: value is not in enum`)
  return errors
}

function expectValid(value, label) {
  const errors = validate(value, schema)
  assert.deepEqual(errors, [], `${label} should validate: ${errors.join('; ')}`)
}
function expectInvalid(value, label) {
  assert.ok(validate(value, schema).length > 0, `${label} should be rejected`)
}

expectValid(fixture, 'checked-in fixture')
const missingRequired = structuredClone(fixture)
delete missingRequired.planDigest
expectInvalid(missingRequired, 'missing required field')
const unknownProperty = { ...fixture, unexpected: true }
expectInvalid(unknownProperty, 'unknown top-level field')
const malformedDigest = { ...fixture, planDigest: 'not-a-sha256' }
expectInvalid(malformedDigest, 'malformed plan digest')
const invalidPhase = { ...fixture, phase: 'execute-shell' }
expectInvalid(invalidPhase, 'unknown phase')
const invalidTime = { ...fixture, recordedAt: 'not-a-time' }
expectInvalid(invalidTime, 'invalid timestamp')
const impossibleDate = { ...fixture, recordedAt: '2026-02-31T00:00:00Z' }
expectInvalid(impossibleDate, 'impossible calendar date')
const duplicateEvidence = { ...fixture, evidenceRefs: ['same', 'same'] }
expectInvalid(duplicateEvidence, 'duplicate evidence reference')
const invalidNestedDigest = { ...fixture, artifact: {
  manifestEntryId: 'entry-1', sourceDigest: 'bad', destinationId: 'dest-1', copyState: 'verified',
} }
expectInvalid(invalidNestedDigest, 'invalid nested artifact digest')

console.log('BDFS host journal schema subset validation passed (fixture + 8 negative cases).')
