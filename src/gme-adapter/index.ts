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

import type { AdapterDescriptor, SemanticLevel } from '../gme/index.js'

/**
 * Explicit host facts that are intentionally absent from registration metadata.
 * The bridge refuses to invent a planner version or idempotency guarantee.
 */
export interface GmePlannerBridgeOptions {
  adapterVersion: string
  idempotent: boolean
}

export interface GmePlannerBridgeResult {
  descriptor: AdapterDescriptor
  warnings: string[]
}

const plannerDirection = (direction: GmeMigrationDirection): 'legacy-to-modern' | 'modern-to-legacy' =>
  direction === 'forward' ? 'legacy-to-modern' : 'modern-to-legacy'

/**
 * Convert validated registration metadata into the legacy planner contract.
 * This is a pure metadata transformation: it never resolves entrypoints or
 * executes adapters. Host-supplied version/idempotency facts are mandatory.
 */
export function toGmePlannerDescriptor(
  value: unknown,
  options: GmePlannerBridgeOptions,
): GmePlannerBridgeResult {
  const validation = validateGmeAdapterDescriptor(value)
  if (!validation.valid) throw new Error('Invalid GME adapter descriptor: ' + validation.errors.join('; '))
  if (!nonEmpty(options?.adapterVersion)) throw new Error('adapterVersion must be supplied by the host')
  if (typeof options.idempotent !== 'boolean') throw new Error('idempotent must be supplied as a boolean by the host')

  const descriptor = value as GmeAdapterDescriptor
  const effects = descriptor.safety.sideEffects
  const sideEffects: AdapterDescriptor['sideEffects'] =
    effects.includes('privileged') ? 'system-mutation' :
    effects.some(effect => ['repository-write', 'network', 'publication', 'signing', 'deployment'].includes(effect)) ? 'external-write' :
    effects.includes('filesystem-write') ? 'workspace-write' : 'read-only'

  const hasLossyTransformation = (descriptor.transformations ?? []).some(item => item.semanticLoss !== 'none')
  const warnings: string[] = []
  if (hasLossyTransformation) warnings.push('One or more declared transformations report semantic loss; mapped capabilities are conservatively downgraded to partial unless explicitly unavailable.')
  if (descriptor.safety.execution === 'explicit') warnings.push('The registration permits execution only under an external explicit authorization gate; the planner output does not grant that authorization.')
  if (descriptor.safety.rollback === 'unsupported' || descriptor.safety.rollback === 'compensation-only') warnings.push('Rollback is not fully supported; host review is required before any future execution.')

  const capabilities = descriptor.capabilities.map(capability => {
    let semanticLevel: SemanticLevel = capability.equivalence
    if (hasLossyTransformation && semanticLevel !== 'unavailable') semanticLevel = 'partial'
    const requiredDependencies = descriptor.dependencies.filter(dependency => dependency.required).map(dependency => dependency.name).sort()
    const description = [
      capability.notes,
      hasLossyTransformation ? 'Descriptor declares potentially lossy transformation(s).' : undefined,
    ].filter(Boolean).join(' ')
    return {
      id: capability.id,
      semanticLevel,
      ...(description ? { description } : {}),
      ...(requiredDependencies.length ? { requires: requiredDependencies } : {}),
    }
  })

  return {
    descriptor: {
      schemaVersion: '1',
      id: descriptor.id,
      version: options.adapterVersion,
      domain: descriptor.domain,
      sourceGenerations: [...descriptor.sourceGenerations],
      targetGenerations: [...descriptor.targetGenerations],
      directions: descriptor.directions.map(plannerDirection),
      capabilities,
      dryRun: descriptor.safety.dryRun,
      idempotent: options.idempotent,
      sideEffects,
    },
    warnings,
  }
}
