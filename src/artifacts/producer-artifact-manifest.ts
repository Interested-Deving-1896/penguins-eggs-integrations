import { buildPenguinsEggsArtifactManifest } from './penguins-eggs.js'
import type { BuildPenguinsEggsArtifactManifestOptions, PenguinsEggsArtifactManifest } from './penguins-eggs.js'
import { isProducerRunResult } from './producer-run-result.js'

export type BuildProducerArtifactManifestOptions = Omit<BuildPenguinsEggsArtifactManifestOptions, 'runId' | 'artifacts'> & { result: unknown }

/** Verify only producer-reported paths; producer metadata is compared, never trusted as host verification. */
export async function buildProducerArtifactManifest(options: BuildProducerArtifactManifestOptions): Promise<PenguinsEggsArtifactManifest> {
  if (!isProducerRunResult(options.result)) throw new Error('Producer result does not satisfy schema version 1.0.0')
  const result = options.result
  if (result.terminalStatus === 'failed' || result.terminalStatus === 'cancelled') throw new Error(`Cannot create an artifact handoff from a ${result.terminalStatus} producer run`)
  if (result.terminalStatus === 'succeeded' && result.process.exitCode !== 0) throw new Error('A succeeded producer run must have exitCode 0')
  for (const artifact of result.artifacts) {
    if (artifact.producer !== result.producer) throw new Error('Artifact producer identity does not match the terminal result producer')
    if (artifact.verification === 'failed-verification') throw new Error(`Producer marked artifact verification as failed: ${artifact.path}`)
  }
  const manifest = await buildPenguinsEggsArtifactManifest({
    runId: result.runId,
    allowedRoots: options.allowedRoots,
    artifacts: result.artifacts.map(({ kind, path }) => ({ kind, path })),
    maxArtifactBytes: options.maxArtifactBytes,
  })
  const bySourcePath = new Map(manifest.artifacts.map(item => [item.sourcePath, item]))
  for (const reported of result.artifacts) {
    const observed = bySourcePath.get(reported.path)
    if (!observed) throw new Error(`Host verification did not produce a manifest record: ${reported.path}`)
    if (reported.sizeBytes !== null && reported.sizeBytes !== observed.sizeBytes) throw new Error(`Producer-reported artifact size does not match host observation: ${reported.path}`)
    if (reported.sha256 !== null && reported.sha256 !== observed.sha256) throw new Error(`Producer-reported artifact SHA-256 does not match host observation: ${reported.path}`)
  }
  return manifest
}
