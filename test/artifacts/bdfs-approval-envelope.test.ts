import { strict as assert } from 'node:assert'
import { describe, it } from 'mocha'
import {
  validateBdfsExecutionApprovalEnvelope,
  transitionBdfsExecutionState,
} from '../../src/artifacts/bdfs-approval-envelope.js'
import type { BdfsExecutionState } from '../../src/artifacts/bdfs-approval-envelope.js'

const digest = 'a'.repeat(64)

function approval() {
  return {
    schemaVersion: '1.0.0',
    approvalId: 'approval-123',
    planSha256: digest,
    approvedBy: 'operator@example.invalid',
    approvedAt: '2026-12-27T18:00:00Z',
    expiresAt: '2026-12-27T18:30:00Z',
    permittedOperations: ['create-staging-directory', 'copy-and-verify', 'create-overlay-workspace'],
    singleUse: true,
  }
}

function state(overrides: Partial<BdfsExecutionState> = {}): BdfsExecutionState {
  return {
    schemaVersion: '1.0.0',
    executionId: 'execution-123',
    planSha256: digest,
    state: 'planned',
    approvalId: null,
    approvalConsumed: false,
    updatedAt: '2026-12-27T18:00:00Z',
    ...overrides,
  }
}

describe('BDFS approval envelope and execution state', () => {
  it('accepts a scoped, time-bounded, single-use approval', () => {
    assert.deepEqual(validateBdfsExecutionApprovalEnvelope(approval()), { valid: true, errors: [] })
  })

  it('rejects a mismatched digest, empty scope, and non-single-use approval', () => {
    const invalid = { ...approval(), planSha256: 'not-a-digest', permittedOperations: [], singleUse: false }
    const result = validateBdfsExecutionApprovalEnvelope(invalid)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('planSha256')))
    assert.ok(result.errors.some(error => error.includes('permittedOperations')))
    assert.ok(result.errors.some(error => error.includes('singleUse')))
  })

  it('rejects duplicate operations and an expiry at or before approval time', () => {
    const invalid = {
      ...approval(),
      expiresAt: '2026-12-27T18:00:00Z',
      permittedOperations: ['copy-and-verify', 'copy-and-verify'],
    }
    const result = validateBdfsExecutionApprovalEnvelope(invalid)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('expiresAt')))
    assert.ok(result.errors.some(error => error.includes('duplicates')))
  })

  it('fails closed for malformed approval input', () => {
    assert.deepEqual(validateBdfsExecutionApprovalEnvelope(null), {
      valid: false,
      errors: ['approval envelope must be an object'],
    })
  })

  it('allows an approval-bound state to enter execution exactly once', () => {
    const current = state({ state: 'approved', approvalId: 'approval-123' })
    const next = state({
      state: 'executing',
      approvalId: 'approval-123',
      approvalConsumed: true,
      updatedAt: '2026-12-27T18:01:00Z',
    })
    const result = transitionBdfsExecutionState(current, next)
    assert.equal(result.valid, true)
    assert.deepEqual(result.errors, [])
  })

  it('rejects execution without consuming an approval', () => {
    const current = state({ state: 'approved', approvalId: 'approval-123' })
    const next = state({
      state: 'executing',
      approvalId: 'approval-123',
      updatedAt: '2026-12-27T18:01:00Z',
    })
    const result = transitionBdfsExecutionState(current, next)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('single-use approval to be consumed')))
  })

  it('rejects changed plan identity, changed approval identity, and time reversal', () => {
    const current = state({ state: 'approved', approvalId: 'approval-123' })
    const next = state({
      state: 'executing',
      approvalId: 'other-approval',
      planSha256: 'b'.repeat(64),
      approvalConsumed: true,
      updatedAt: '2026-12-27T17:59:00Z',
    })
    const result = transitionBdfsExecutionState(current, next)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('planSha256')))
    assert.ok(result.errors.some(error => error.includes('approvalId')))
    assert.ok(result.errors.some(error => error.includes('updatedAt')))
  })

  it('does not allow terminal states to be reopened or retried', () => {
    const current = state({
      state: 'failed',
      approvalId: 'approval-123',
      approvalConsumed: true,
    })
    const next = state({
      state: 'executing',
      approvalId: 'approval-123',
      approvalConsumed: true,
      updatedAt: '2026-12-27T18:02:00Z',
    })
    const result = transitionBdfsExecutionState(current, next)
    assert.equal(result.valid, false)
    assert.ok(result.errors.some(error => error.includes('state transition is not allowed')))
  })
})
