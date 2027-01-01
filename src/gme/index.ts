/**
 * Generation Migration Engine (GME) planning primitives.
 * Read-only discovery and deterministic planning; never executes adapters.
 */
export type MigrationDirection = 'legacy-to-modern' | 'modern-to-legacy'
export type SemanticLevel = 'native' | 'equivalent' | 'partial' | 'unavailable'
export type MigrationDisposition = 'portable' | 'adaptation-required' | 'conditional' | 'manual' | 'unsupported'
export interface GenerationRef { id: string; version: string; revision: string }
export interface AdapterCapability { id: string; semanticLevel: SemanticLevel; description?: string; requires?: string[] }
export interface AdapterDescriptor {
  schemaVersion: '1'; id: string; version: string; domain: string
  sourceGenerations: string[]; targetGenerations: string[]; directions: MigrationDirection[]
  capabilities: AdapterCapability[]; dryRun: boolean; idempotent: boolean
  sideEffects: 'read-only' | 'workspace-write' | 'external-write' | 'system-mutation'
  entrypoint?: string
}
export interface MigrationRequest {
  source: GenerationRef; target: GenerationRef; direction: MigrationDirection
  requestedCapabilities: string[]; availableDependencies?: string[]
}
export interface PlannedCapability {
  id: string; disposition: MigrationDisposition; adapterId?: string; adapterVersion?: string
  semanticLevel?: SemanticLevel; explanation: string; missingDependencies: string[]
}
export interface MigrationPlan {
  schemaVersion: '1'; planId: string; source: GenerationRef; target: GenerationRef
  direction: MigrationDirection; status: 'ready-for-review' | 'review-required' | 'blocked'
  executionAllowed: false; capabilities: PlannedCapability[]; warnings: string[]
}
const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0
function validateGeneration(ref: GenerationRef, label: string): void {
  for (const key of ['id', 'version', 'revision'] as const) {
    if (!ref[key] || !ref[key].trim()) throw new Error(label + '.' + key + ' must be a non-empty string')
  }
}
export function validateAdapterDescriptor(d: AdapterDescriptor): string[] {
  const errors: string[] = []
  if (d.schemaVersion !== '1') errors.push('unsupported schemaVersion')
  if (!d.id?.trim()) errors.push('id is required')
  if (!d.version?.trim()) errors.push('version is required')
  if (!d.domain?.trim()) errors.push('domain is required')
  const validateStringList = (value: unknown, label: string): void => {
    if (!Array.isArray(value) || value.length === 0) {
      errors.push(label + ' must be a non-empty array')
      return
    }
    if (value.some(item => typeof item !== 'string' || !item.trim())) errors.push(label + ' must contain only non-empty strings')
    if (new Set(value).size !== value.length) errors.push(label + ' must not contain duplicates')
  }
  validateStringList(d.sourceGenerations, 'sourceGenerations')
  validateStringList(d.targetGenerations, 'targetGenerations')
  if (!Array.isArray(d.directions) || d.directions.length === 0) {
    errors.push('directions must be a non-empty array')
  } else {
    if (d.directions.some(direction => !['legacy-to-modern', 'modern-to-legacy'].includes(direction))) errors.push('directions contains an invalid migration direction')
    if (new Set(d.directions).size !== d.directions.length) errors.push('directions must not contain duplicates')
  }
  if (!Array.isArray(d.capabilities)) errors.push('capabilities must be an array')
  if (Array.isArray(d.capabilities)) {
    if (new Set(d.capabilities.map(c => c.id)).size !== d.capabilities.length) errors.push('capability IDs must be unique within an adapter')
    for (const capability of d.capabilities) {
      if (!capability || typeof capability.id !== 'string' || !capability.id.trim()) errors.push('every capability requires a non-empty id')
      if (!['native', 'equivalent', 'partial', 'unavailable'].includes(capability.semanticLevel)) errors.push('capability semanticLevel is invalid')
      if (capability.description !== undefined && typeof capability.description !== 'string') errors.push('capability description must be a string')
      if (capability.requires !== undefined && (!Array.isArray(capability.requires) || capability.requires.some(dep => typeof dep !== 'string' || !dep.trim()) || new Set(capability.requires).size !== capability.requires.length)) errors.push('capability requires must contain unique non-empty dependency strings')
    }
  }
  if (typeof d.dryRun !== 'boolean') errors.push('dryRun must be boolean')
  if (typeof d.idempotent !== 'boolean') errors.push('idempotent must be boolean')
  if (!['read-only', 'workspace-write', 'external-write', 'system-mutation'].includes(d.sideEffects)) errors.push('sideEffects is invalid')
  return errors
}
/** Discover compatible descriptors without importing or executing entrypoints. */
export function discoverAdapters(descriptors: AdapterDescriptor[], request: MigrationRequest): AdapterDescriptor[] {
  validateGeneration(request.source, 'source')
  validateGeneration(request.target, 'target')
  if (request.source.id === request.target.id && request.source.revision === request.target.revision) throw new Error('source and target must not be the same generation revision')
  return descriptors.filter(d => {
    if (validateAdapterDescriptor(d).length) return false
    return d.directions.includes(request.direction) && d.sourceGenerations.includes(request.source.id) && d.targetGenerations.includes(request.target.id)
  }).sort((a, b) => compare(a.id, b.id) || compare(a.version, b.version))
}
/** Create a deterministic plan. This never authorizes or performs execution. */
export function createMigrationPlan(descriptors: AdapterDescriptor[], request: MigrationRequest): MigrationPlan {
  const candidates = discoverAdapters(descriptors, request)
  const available = new Set(request.availableDependencies ?? [])
  const capabilities: PlannedCapability[] = request.requestedCapabilities.slice().sort(compare).map(id => {
    const matches = candidates.flatMap(adapter => adapter.capabilities.filter(c => c.id === id).map(capability => ({ adapter, capability }))).sort((a, b) => compare(a.adapter.id, b.adapter.id))
    if (!matches.length) return { id, disposition: 'manual', explanation: 'No compatible declared adapter provides this capability.', missingDependencies: [] }
    if (matches.length > 1) return {
      id, disposition: 'manual',
      explanation: 'Multiple compatible adapter descriptors provide this capability; pin one adapter version explicitly before planning.',
      missingDependencies: [],
    }
    const { adapter, capability } = matches[0]
    const missing = (capability.requires ?? []).filter(dep => !available.has(dep)).sort(compare)
    const base = { id, adapterId: adapter.id, adapterVersion: adapter.version, semanticLevel: capability.semanticLevel, missingDependencies: missing }
    if (capability.semanticLevel === 'unavailable') return { ...base, disposition: 'unsupported', explanation: 'The adapter explicitly declares this capability unavailable in the target generation.' }
    if (missing.length || adapter.sideEffects !== 'read-only' || !adapter.dryRun) {
      const reasons = [
        ...(missing.length ? ['Missing dependencies: ' + missing.join(', ') + '.'] : []),
        ...(adapter.sideEffects !== 'read-only' ? ['Adapter declares ' + adapter.sideEffects + ' side effects; explicit execution review is required.'] : []),
        ...(!adapter.dryRun ? ['Adapter does not declare dry-run support.'] : []),
      ]
      return { ...base, disposition: 'conditional', explanation: reasons.join(' ') }
    }
    if (capability.semanticLevel === 'partial') return { ...base, disposition: 'adaptation-required', explanation: 'Partial semantic compatibility; review the documented adaptation before proceeding.' }
    return { ...base, disposition: 'portable', explanation: 'Compatible adapter declares this capability and supports dry-run without external side effects.' }
  })
  const warnings = [
    'Planning is read-only. No adapter entrypoint was loaded or executed.',
    'Execution authorization, conflict resolution, rollback, and repository writes belong to the consuming GME host.',
    'Back-porting is not assumed to be a lossless reverse migration; unsupported semantics remain explicit.',
  ]
  if (capabilities.some(c => c.disposition === 'unsupported' || c.disposition === 'manual')) warnings.push('One or more capabilities require manual handling or are unsupported.')
  if (capabilities.some(c => c.disposition === 'conditional' || c.disposition === 'adaptation-required')) warnings.push('One or more capabilities require dependency, side-effect, or semantic review.')
  const planId = [
    request.source.id, request.source.version, request.source.revision,
    request.target.id, request.target.version, request.target.revision, request.direction,
    ...candidates.map(a => 'candidate:' + a.id + '@' + a.version),
    ...capabilities.map(c => [c.id, c.disposition, c.adapterId ?? '-', c.adapterVersion ?? '-', c.semanticLevel ?? '-', c.missingDependencies.join(',')].join(':')),
  ].join('|')
  const blocked = capabilities.some(c => c.disposition === 'unsupported')
  const review = capabilities.some(c => c.disposition !== 'portable')
  return {
    schemaVersion: '1', planId, source: { ...request.source }, target: { ...request.target }, direction: request.direction,
    status: blocked ? 'blocked' : review ? 'review-required' : 'ready-for-review',
    executionAllowed: false, capabilities, warnings,
  }
}
