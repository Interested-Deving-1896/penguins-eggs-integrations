import { PENGUINS_EGGS_ARTIFACT_KINDS } from './penguins-eggs.js'
import type { PenguinsEggsArtifactKind } from './penguins-eggs.js'

export const PRODUCER_TERMINAL_STATUSES = [
  'succeeded',
  'failed',
  'cancelled',
  'partial',
] as const

export type ProducerTerminalStatus = typeof PRODUCER_TERMINAL_STATUSES[number]

export const PRODUCER_ARTIFACT_VERIFICATION_STATES = [
  'verified',
  'pending-verification',
  'failed-verification',
] as const

export type ProducerArtifactVerificationState =
  typeof PRODUCER_ARTIFACT_VERIFICATION_STATES[number]

export interface ProducerRunArtifact {
  kind: PenguinsEggsArtifactKind
  path: string
  producer: string
  verification: ProducerArtifactVerificationState
  sizeBytes: number | null
  sha256: string | null
}

export interface ProducerOptionalStep {
  id: string
  status: 'completed' | 'skipped' | 'failed'
  reason?: string
}

export interface ProducerRunResult {
  schemaVersion: '1.0.0'
  requestId: string
  runId: string
  producer: string
  terminalStatus: ProducerTerminalStatus
  process: {
    exitCode: number
    startedAt: string
    completedAt: string
  }
  postProcessingStatus: 'completed' | 'partial' | 'failed' | 'not-run'
  artifacts: ProducerRunArtifact[]
  optionalSteps: ProducerOptionalStep[]
  warnings: string[]
}

export interface LegacyEggsGuiCompatibilityResult {
  schemaVersion: '1.0.0'
  compatibility: 'legacy-incomplete'
  producer: 'eggs-gui'
  observedExitCode: number
  requestId: string | null
  runId: string | null
  artifacts: []
  automaticArtifactHandoff: false
  limitations: string[]
}

/**
 * Runtime shape guard for the versioned producer contract. It deliberately
 * validates structure only; artifact authenticity and filesystem containment
 * remain the host's responsibility.
 */
export function isProducerRunResult(value: unknown): value is ProducerRunResult {
  if (!value || typeof value !== 'object') return false
  const result = value as Record<string, unknown>
  if (
    result.schemaVersion !== '1.0.0' ||
    typeof result.requestId !== 'string' || result.requestId.trim() === '' ||
    typeof result.runId !== 'string' || result.runId.trim() === '' ||
    typeof result.producer !== 'string' || result.producer.trim() === '' ||
    !PRODUCER_TERMINAL_STATUSES.includes(result.terminalStatus as ProducerTerminalStatus) ||
    !Array.isArray(result.artifacts) ||
    !Array.isArray(result.optionalSteps) ||
    !Array.isArray(result.warnings)
  ) return false

  const process = result.process
  if (!process || typeof process !== 'object') return false
  const p = process as Record<string, unknown>
  if (
    !Number.isSafeInteger(p.exitCode) ||
    typeof p.startedAt !== 'string' || Number.isNaN(Date.parse(p.startedAt)) ||
    typeof p.completedAt !== 'string' || Number.isNaN(Date.parse(p.completedAt))
  ) return false

  if (!['completed', 'partial', 'failed', 'not-run'].includes(String(result.postProcessingStatus))) {
    return false
  }

  for (const artifact of result.artifacts) {
    if (!artifact || typeof artifact !== 'object') return false
    const a = artifact as Record<string, unknown>
    if (
      !PENGUINS_EGGS_ARTIFACT_KINDS.includes(a.kind as PenguinsEggsArtifactKind) ||
      typeof a.path !== 'string' || !a.path.startsWith('/') ||
      typeof a.producer !== 'string' ||
      !PRODUCER_ARTIFACT_VERIFICATION_STATES.includes(a.verification as ProducerArtifactVerificationState) ||
      !(a.sizeBytes === null || (Number.isSafeInteger(a.sizeBytes) && (a.sizeBytes as number) >= 0)) ||
      !(a.sha256 === null || (typeof a.sha256 === 'string' && /^[a-f0-9]{64}$/.test(a.sha256)))
    ) return false
    if (a.verification === 'verified' && (a.sizeBytes === null || a.sha256 === null)) return false
  }

  for (const step of result.optionalSteps) {
    if (!step || typeof step !== 'object') return false
    const s = step as Record<string, unknown>
    if (
      typeof s.id !== 'string' || s.id.trim() === '' ||
      !['completed', 'skipped', 'failed'].includes(String(s.status)) ||
      (s.reason !== undefined && typeof s.reason !== 'string')
    ) return false
  }

  return result.warnings.every(warning => typeof warning === 'string')
}

/**
 * Maps only the currently observed legacy eggs-gui { exitCode } result.
 * Host identifiers are accepted only when supplied by the caller. The bridge
 * never manufactures correlation IDs or artifact evidence.
 */
export function adaptLegacyEggsGuiResult(
  input: unknown,
  hostContext: { requestId?: string; runId?: string } = {},
): LegacyEggsGuiCompatibilityResult {
  if (!input || typeof input !== 'object' || !Number.isSafeInteger((input as Record<string, unknown>).exitCode)) {
    throw new Error('Legacy eggs-gui result must contain a safe integer exitCode')
  }

  const result = input as { exitCode: number }
  const limitations = [
    'The inspected legacy handler does not return taskId or a producer run identifier.',
    'The inspected stream notifications do not carry a run correlation identifier.',
    'No structured artifact list, paths, kinds, sizes, or SHA-256 values are returned.',
    'An exit code alone does not establish artifact existence or provenance.',
  ]
  if (!hostContext.requestId) limitations.push('No host requestId was supplied; request correlation is unavailable.')
  if (!hostContext.runId) limitations.push('No host runId was supplied; immutable run correlation is unavailable.')

  return {
    schemaVersion: '1.0.0',
    compatibility: 'legacy-incomplete',
    producer: 'eggs-gui',
    observedExitCode: result.exitCode,
    requestId: hostContext.requestId ?? null,
    runId: hostContext.runId ?? null,
    artifacts: [],
    automaticArtifactHandoff: false,
    limitations,
  }
}
