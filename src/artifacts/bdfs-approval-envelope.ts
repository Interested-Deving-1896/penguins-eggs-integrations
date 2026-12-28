export const BDFS_APPROVABLE_OPERATIONS = [
  'create-staging-directory',
  'copy-and-verify',
  'create-overlay-workspace',
] as const

export type BdfsApprovableOperation = typeof BDFS_APPROVABLE_OPERATIONS[number]

export interface BdfsExecutionApprovalEnvelope {
  schemaVersion: '1.0.0'
  approvalId: string
  planSha256: string
  approvedBy: string
  approvedAt: string
  expiresAt: string
  permittedOperations: BdfsApprovableOperation[]
  singleUse: true
}

export interface BdfsExecutionApprovalValidation {
  valid: boolean
  errors: string[]
}

/**
 * Validate the shape and internal consistency of an operator approval record.
 * This does not authenticate the approver, verify a signature, hash a plan,
 * consult revocation storage, or authorize execution.
 */
export function validateBdfsExecutionApprovalEnvelope(
  value: unknown,
): BdfsExecutionApprovalValidation {
  const errors: string[] = []
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { valid: false, errors: ['approval envelope must be an object'] }
  }

  const approval = value as Partial<BdfsExecutionApprovalEnvelope>
  if (approval.schemaVersion !== '1.0.0') errors.push('schemaVersion must be 1.0.0')
  if (typeof approval.approvalId !== 'string' || approval.approvalId.trim() === '') {
    errors.push('approvalId must be non-empty')
  }
  if (typeof approval.planSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(approval.planSha256)) {
    errors.push('planSha256 must be lowercase SHA-256 hex')
  }
  if (typeof approval.approvedBy !== 'string' || approval.approvedBy.trim() === '') {
    errors.push('approvedBy must identify the approving operator')
  }
  if (!isDateTime(approval.approvedAt)) errors.push('approvedAt must be an ISO date-time')
  if (!isDateTime(approval.expiresAt)) errors.push('expiresAt must be an ISO date-time')
  if (isDateTime(approval.approvedAt) && isDateTime(approval.expiresAt) &&
      Date.parse(approval.expiresAt) <= Date.parse(approval.approvedAt)) {
    errors.push('expiresAt must be later than approvedAt')
  }
  if (!Array.isArray(approval.permittedOperations) ||
      approval.permittedOperations.length === 0 ||
      approval.permittedOperations.some(operation =>
        !BDFS_APPROVABLE_OPERATIONS.includes(operation as BdfsApprovableOperation))) {
    errors.push('permittedOperations must contain one or more supported operations')
  } else if (new Set(approval.permittedOperations).size !== approval.permittedOperations.length) {
    errors.push('permittedOperations must not contain duplicates')
  }
  if (approval.singleUse !== true) errors.push('singleUse must be true')

  return { valid: errors.length === 0, errors }
}

export type BdfsExecutionStatus =
  | 'planned'
  | 'awaiting-approval'
  | 'approved'
  | 'executing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'revoked'

export interface BdfsExecutionState {
  schemaVersion: '1.0.0'
  executionId: string
  planSha256: string
  state: BdfsExecutionStatus
  approvalId: string | null
  approvalConsumed: boolean
  updatedAt: string
}

export interface BdfsExecutionStateTransition {
  valid: boolean
  state: BdfsExecutionState
  errors: string[]
}

const ALLOWED_TRANSITIONS: Record<BdfsExecutionStatus, readonly BdfsExecutionStatus[]> = {
  planned: ['awaiting-approval', 'cancelled'],
  'awaiting-approval': ['approved', 'cancelled', 'expired'],
  approved: ['executing', 'cancelled', 'expired', 'revoked'],
  executing: ['succeeded', 'failed', 'cancelled'],
  succeeded: [],
  failed: [],
  cancelled: [],
  expired: [],
  revoked: [],
}

/**
 * Apply a pure state transition. Entering "executing" consumes the single-use
 * approval. Terminal states cannot be reopened or retried through this model.
 * No process, filesystem, mount, or BDFS operation is performed.
 */
export function transitionBdfsExecutionState(
  current: BdfsExecutionState,
  next: BdfsExecutionState,
): BdfsExecutionStateTransition {
  const errors: string[] = []
  if (!current || !next || typeof current !== 'object' || typeof next !== 'object') {
    return { valid: false, state: next, errors: ['current and next states must be objects'] }
  }
  if (current.schemaVersion !== '1.0.0' || next.schemaVersion !== '1.0.0') {
    errors.push('schemaVersion must be 1.0.0')
  }
  if (!current.executionId || next.executionId !== current.executionId) {
    errors.push('executionId must remain immutable')
  }
  if (!/^[a-f0-9]{64}$/.test(current.planSha256) ||
      next.planSha256 !== current.planSha256) {
    errors.push('planSha256 must remain immutable lowercase SHA-256')
  }
  if (!isExecutionStatus(current.state) || !isExecutionStatus(next.state) ||
      !ALLOWED_TRANSITIONS[current.state]?.includes(next.state)) {
    errors.push('state transition is not allowed')
  }
  if (next.approvalId !== current.approvalId) errors.push('approvalId must remain immutable')
  if (current.approvalConsumed && !next.approvalConsumed) {
    errors.push('consumed approval cannot become unconsumed')
  }
  if (Date.parse(next.updatedAt) <= Date.parse(current.updatedAt) ||
      !isDateTime(next.updatedAt)) {
    errors.push('updatedAt must be a valid time later than the current state')
  }
  if (next.state === 'approved' && (!next.approvalId || next.approvalConsumed)) {
    errors.push('approved state requires an approvalId that has not been consumed')
  }
  if (next.state === 'executing' && (!next.approvalId || !next.approvalConsumed)) {
    errors.push('executing state requires the single-use approval to be consumed')
  }
  if (next.state !== 'executing' && next.state !== 'succeeded' &&
      next.state !== 'failed' && next.state !== 'cancelled' &&
      next.approvalConsumed) {
    errors.push('approval may only be consumed when execution starts')
  }

  return { valid: errors.length === 0, state: next, errors }
}

function isExecutionStatus(value: unknown): value is BdfsExecutionStatus {
  return typeof value === 'string' && value in ALLOWED_TRANSITIONS
}

function isDateTime(value: unknown): value is string {
  return typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
}
