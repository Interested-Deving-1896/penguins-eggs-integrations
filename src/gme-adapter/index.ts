/**
 * GME adapter descriptor contract.
 * Discovery validates declarative metadata and never loads adapter implementation code.
 */
export type GmeAdapterMaturity = 'planned' | 'experimental' | 'stable' | 'deprecated'
export type GmeMigrationDirection = 'forward' | 'backport'
export type GmeCapabilityEquivalence = 'native' | 'equivalent' | 'partial' | 'unavailable'
export type GmeSemanticLoss = 'none' | 'documented' | 'conditional' | 'unknown'

export interface GmeAdapterDescriptor {
  schemaVersion: '1.0.0'
  id: string
  domain: string
  maturity: GmeAdapterMaturity
  owner: string
  license: string
  sourceGenerations: string[]
  targetGenerations: string[]
  directions: GmeMigrationDirection[]
  capabilities: Array<{ id: string; equivalence: GmeCapabilityEquivalence; notes?: string }>
  compatibility: { coreApi: string; sourceSchema: string; targetSchema: string }
  dependencies: Array<{ name: string; kind: 'runtime' | 'build' | 'host-api' | 'external-service'; required: boolean; version?: string }>
  transformations?: Array<{ id: string; from: string; to: string; semanticLoss: GmeSemanticLoss; notes?: string }>
  safety: {
    discovery: 'metadata-only'
    execution: 'never' | 'explicit'
    sideEffects: Array<'filesystem-write' | 'repository-write' | 'network' | 'privileged' | 'publication' | 'signing' | 'deployment'>
    dryRun: boolean
    rollback: 'supported' | 'compensation-only' | 'unsupported' | 'not-applicable'
  }
  evidence: { tests: string[]; fixtures: string[]; documentation?: string[] }
}
export interface GmeDescriptorValidation { valid: boolean; errors: string[] }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0
const isStringArray = (value: unknown, nonEmpty = false): value is string[] =>
  Array.isArray(value) && (!nonEmpty || value.length > 0) && value.every(isNonEmptyString)
const includesOnly = (value: unknown, allowed: readonly string[]): boolean =>
  typeof value === 'string' && allowed.includes(value)

/** Dependency-free runtime guard for consumers; JSON Schema is the normative complete contract. */
export function validateGmeAdapterDescriptor(value: unknown): GmeDescriptorValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { valid: false, errors: ['descriptor must be an object'] }
  for (const key of ['id', 'domain', 'owner', 'license']) {
    if (!isNonEmptyString(value[key])) errors.push(key + ' must be a non-empty string')
  }
  if (value.schemaVersion !== '1.0.0') errors.push('schemaVersion must be 1.0.0')
  if (!includesOnly(value.maturity, ['planned', 'experimental', 'stable', 'deprecated'])) errors.push('maturity is not supported')
  for (const key of ['sourceGenerations', 'targetGenerations'] as const) {
    if (!isStringArray(value[key], true)) errors.push(key + ' must be a non-empty string array')
  }
  if (!Array.isArray(value.directions) || value.directions.length === 0 ||
      !value.directions.every(item => includesOnly(item, ['forward', 'backport']))) {
    errors.push('directions must contain forward and/or backport')
  }
  if (!Array.isArray(value.capabilities) || value.capabilities.length === 0 ||
      !value.capabilities.every(item => isRecord(item) && isNonEmptyString(item.id) &&
        includesOnly(item.equivalence, ['native', 'equivalent', 'partial', 'unavailable']))) {
    errors.push('capabilities must contain valid capability IDs and equivalence levels')
  }
  if (!isRecord(value.compatibility) || !isNonEmptyString(value.compatibility.coreApi) ||
      !isNonEmptyString(value.compatibility.sourceSchema) || !isNonEmptyString(value.compatibility.targetSchema)) {
    errors.push('compatibility must declare coreApi, sourceSchema, and targetSchema')
  }
  if (!Array.isArray(value.dependencies) ||
      !value.dependencies.every(item => isRecord(item) && isNonEmptyString(item.name) &&
        includesOnly(item.kind, ['runtime', 'build', 'host-api', 'external-service']) && typeof item.required === 'boolean')) {
    errors.push('dependencies must declare name, kind, and required for every entry')
  }
  if (value.transformations !== undefined &&
      (!Array.isArray(value.transformations) ||
       !value.transformations.every(item => isRecord(item) && isNonEmptyString(item.id) &&
         isNonEmptyString(item.from) && isNonEmptyString(item.to) &&
         includesOnly(item.semanticLoss, ['none', 'documented', 'conditional', 'unknown'])))) {
    errors.push('transformations contains an invalid mapping')
  }
  const safety = value.safety
  if (!isRecord(safety) || safety.discovery !== 'metadata-only' ||
      !includesOnly(safety.execution, ['never', 'explicit']) || !Array.isArray(safety.sideEffects) ||
      typeof safety.dryRun !== 'boolean' ||
      !includesOnly(safety.rollback, ['supported', 'compensation-only', 'unsupported', 'not-applicable'])) {
    errors.push('safety must declare metadata-only discovery, execution, sideEffects, dryRun, and rollback')
  }
  if (!isRecord(value.evidence) || !Array.isArray(value.evidence.tests) ||
      !value.evidence.tests.every(isNonEmptyString) || !Array.isArray(value.evidence.fixtures) ||
      !value.evidence.fixtures.every(isNonEmptyString)) {
    errors.push('evidence must include tests and fixtures arrays')
  }
  return { valid: errors.length === 0, errors }
}
