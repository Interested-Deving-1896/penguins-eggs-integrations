import { buildBdfsArtifactStagingPlan } from './bdfs-staging-plan.js'
import type { BdfsArtifactStagingPlan } from './bdfs-staging-plan.js'
import { buildProducerArtifactManifest } from './producer-artifact-manifest.js'
import type { BuildProducerArtifactManifestOptions } from './producer-artifact-manifest.js'
import type { PenguinsEggsArtifactManifest } from './penguins-eggs.js'

export type BuildProducerBdfsStagingPlanOptions =
  BuildProducerArtifactManifestOptions & {
    stagingRoot: string
    workspaceName: string
  }

export interface ProducerBdfsStagingPlanResult {
  manifest: PenguinsEggsArtifactManifest
  plan: BdfsArtifactStagingPlan
}

/**
 * Compose host verification and the existing BDFS dry-run planner.
 * Reads and hashes only producer-reported artifacts; never copies, mounts,
 * invokes BDFS, or performs any other staging operation.
 */
export async function buildProducerBdfsStagingPlan(
  options: BuildProducerBdfsStagingPlanOptions,
): Promise<ProducerBdfsStagingPlanResult> {
  const manifest = await buildProducerArtifactManifest({
    result: options.result,
    allowedRoots: options.allowedRoots,
    maxArtifactBytes: options.maxArtifactBytes,
  })
  const plan = buildBdfsArtifactStagingPlan({
    manifest,
    stagingRoot: options.stagingRoot,
    workspaceName: options.workspaceName,
  })
  return { manifest, plan }
}
