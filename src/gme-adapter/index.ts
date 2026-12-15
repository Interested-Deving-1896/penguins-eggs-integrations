/** Declarative GME adapter descriptor contract; validation never loads adapter code. */
export type GmeAdapterMaturity = 'planned' | 'experimental' | 'stable' | 'deprecated'
export type GmeMigrationDirection = 'forward' | 'backport'
export type GmeCapabilityEquivalence = 'native' | 'equivalent' | 'partial' | 'unavailable'
export type GmeSemanticLoss = 'none' | 'documented' | 'conditional' | 'unknown'
export interface GmeAdapterDescriptor {
  schemaVersion: '1.0.0'; id: string; domain: string; maturity: GmeAdapterMaturity
  owner: string; license: string; sourceGenerations: string[]; targetGenerations: string[]
  directions: GmeMigrationDirection[]
  capabilities: Array<{ id: string; equivalence: GmeCapabilityEquivalence; notes?: string }>
  compatibility: { coreApi: string; sourceSchema: string; targetSchema: string }
  dependencies: Array<{ name: string; kind: 'runtime' | 'build' | 'host-api' | 'external-service'; required: boolean; version?: string }>
  transformations?: Array<{ id: string; from: string; to: string; semanticLoss: GmeSemanticLoss; notes?: string }>
  safety: { discovery: 'metadata-only'; execution: 'never' | 'explicit'; sideEffects: Array<'filesystem-write' | 'repository-write' | 'network' | 'privileged' | 'publication' | 'signing' | 'deployment'>; dryRun: boolean; rollback: 'supported' | 'compensation-only' | 'unsupported' | 'not-applicable' }
  evidence: { tests: string[]; fixtures: string[]; documentation?: string[] }
}
export interface GmeDescriptorValidation { valid: boolean; errors: string[] }
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0
const stringArray = (v: unknown, required = false): v is string[] => Array.isArray(v) && (!required || v.length > 0) && v.every(nonEmpty)
const oneOf = (v: unknown, allowed: readonly string[]): boolean => typeof v === 'string' && allowed.includes(v)
/** Dependency-free runtime guard; the JSON Schema is the normative complete contract. */
export function validateGmeAdapterDescriptor(value: unknown): GmeDescriptorValidation {
  const errors: string[] = []
  if (!isRecord(value)) return { valid: false, errors: ['descriptor must be an object'] }
  for (const key of ['id', 'domain', 'owner', 'license']) if (!nonEmpty(value[key])) errors.push(key + ' must be a non-empty string')
  if (value.schemaVersion !== '1.0.0') errors.push('schemaVersion must be 1.0.0')
  if (!oneOf(value.maturity, ['planned', 'experimental', 'stable', 'deprecated'])) errors.push('maturity is not supported')
  for (const key of ['sourceGenerations', 'targetGenerations'] as const) if (!stringArray(value[key], true)) errors.push(key + ' must be a non-empty string array')
  if (!Array.isArray(value.directions) || value.directions.length === 0 || !value.directions.every(x => oneOf(x, ['forward', 'backport']))) errors.push('directions must contain forward and/or backport')
  if (!Array.isArray(value.capabilities) || value.capabilities.length === 0 || !value.capabilities.every(x => isRecord(x) && nonEmpty(x.id) && oneOf(x.equivalence, ['native', 'equivalent', 'partial', 'unavailable']))) errors.push('capabilities must contain valid capability IDs and equivalence levels')
  if (!isRecord(value.compatibility) || !nonEmpty(value.compatibility.coreApi) || !nonEmpty(value.compatibility.sourceSchema) || !nonEmpty(value.compatibility.targetSchema)) errors.push('compatibility must declare coreApi, sourceSchema, and targetSchema')
  if (!Array.isArray(value.dependencies) || !value.dependencies.every(x => isRecord(x) && nonEmpty(x.name) && oneOf(x.kind, ['runtime', 'build', 'host-api', 'external-service']) && typeof x.required === 'boolean')) errors.push('dependencies must declare name, kind, and required for every entry')
  if (value.transformations !== undefined && (!Array.isArray(value.transformations) || !value.transformations.every(x => isRecord(x) && nonEmpty(x.id) && nonEmpty(x.from) && nonEmpty(x.to) && oneOf(x.semanticLoss, ['none', 'documented', 'conditional', 'unknown'])))) errors.push('transformations contains an invalid mapping')
  const safety = value.safety
  if (!isRecord(safety) || safety.discovery !== 'metadata-only' || !oneOf(safety.execution, ['never', 'explicit']) || !Array.isArray(safety.sideEffects) || !safety.sideEffects.every(x => oneOf(x, ['filesystem-write', 'repository-write', 'network', 'privileged', 'publication', 'signing', 'deployment'])) || typeof safety.dryRun !== 'boolean' || !oneOf(safety.rollback, ['supported', 'compensation-only', 'unsupported', 'not-applicable'])) errors.push('safety must declare metadata-only discovery, execution, sideEffects, dryRun, and rollback')
  if (!isRecord(value.evidence) || !stringArray(value.evidence.tests) || !stringArray(value.evidence.fixtures)) errors.push('evidence must include tests and fixtures arrays')
  return { valid: errors.length === 0, errors }
}
