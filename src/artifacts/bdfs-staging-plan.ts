import path from 'node:path'
import type { PenguinsEggsArtifactManifest } from './penguins-eggs.js'

export interface BuildBdfsArtifactStagingPlanOptions {
  manifest: PenguinsEggsArtifactManifest
  /** Host-owned parent directory for staged copies; must be absolute. */
  stagingRoot: string
  /** BDFS workspace name. Uses the same bounded component policy as BDFS PR #297. */
  workspaceName: string
}

export interface BdfsArtifactCopyStep {
  type: 'copy-and-verify'
  sourcePath: string
  destinationPath: string
  expectedSizeBytes: number
  expectedSha256: string
}

export interface BdfsArtifactStagingPlan {
  schemaVersion: '1.0.0'
  runId: string
  workspaceName: string
  stagingDirectory: string
  backend: 'overlay'
  executable: 'bdfs'
  steps: Array<
    | { type: 'create-staging-directory'; path: string }
    | BdfsArtifactCopyStep
    | { type: 'create-overlay-workspace'; argv: string[] }
  >
  preconditions: string[]
  requiresExplicitExecution: true
  requiresPrivilegedOperations: true
}

/**
 * Produce a pure, non-executing plan for copying verified artifact records into
 * a host-owned directory and creating a BDFS overlay workspace over that tree.
 *
 * This function performs no filesystem access, copying, mounting, shell
 * execution, workspace creation, cleanup, demotion, or OSTree operation.
 */
export function buildBdfsArtifactStagingPlan(
  options: BuildBdfsArtifactStagingPlanOptions,
): BdfsArtifactStagingPlan {
  const { manifest, workspaceName } = options
  if (!manifest || manifest.schemaVersion !== '1.0.0' ||
      typeof manifest.runId !== 'string' || manifest.runId.trim() === '') {
    throw new Error('A valid Penguins-Eggs artifact manifest is required')
  }
  if (!Array.isArray(manifest.artifacts) || manifest.artifacts.length === 0) {
    throw new Error('At least one verified artifact is required for BDFS staging')
  }
  if (typeof workspaceName !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(workspaceName)) {
    throw new Error('workspaceName must be a safe 1-64 character path component')
  }
  if (typeof options.stagingRoot !== 'string' || !path.isAbsolute(options.stagingRoot)) {
    throw new Error('stagingRoot must be an absolute host-owned directory')
  }

  const stagingRoot = path.resolve(options.stagingRoot)
  if (stagingRoot === path.parse(stagingRoot).root) {
    throw new Error('stagingRoot must not be a filesystem root')
  }

  // Hash the opaque host run ID rather than placing it directly in a path.
  const runKey = createRunKey(manifest.runId)
  const stagingDirectory = path.join(stagingRoot, `penguins-eggs-${runKey}`)

  const steps: BdfsArtifactStagingPlan['steps'] = [
    { type: 'create-staging-directory', path: stagingDirectory },
  ]

  manifest.artifacts.forEach((artifact, index) => {
    if (!artifact || typeof artifact.path !== 'string' || !path.isAbsolute(artifact.path)) {
      throw new Error(`Artifact ${index} must have an absolute canonical path`)
    }
    if (!Number.isSafeInteger(artifact.sizeBytes) || artifact.sizeBytes < 0) {
      throw new Error(`Artifact ${index} has an invalid sizeBytes value`)
    }
    if (!/^[a-f0-9]{64}$/.test(artifact.sha256)) {
      throw new Error(`Artifact ${index} has an invalid SHA-256 digest`)
    }
    const ordinal = String(index + 1).padStart(4, '0')
    steps.push({
      type: 'copy-and-verify',
      sourcePath: artifact.path,
      destinationPath: path.join(stagingDirectory, `artifact-${ordinal}-${artifact.sha256.slice(0, 12)}`),
      expectedSizeBytes: artifact.sizeBytes,
      expectedSha256: artifact.sha256,
    })
  })

  steps.push({
    type: 'create-overlay-workspace',
    argv: ['dev', 'create', '--name', workspaceName, '--source', stagingDirectory, '--backend', 'overlay'],
  })

  return {
    schemaVersion: '1.0.0',
    runId: manifest.runId,
    workspaceName,
    stagingDirectory,
    backend: 'overlay',
    executable: 'bdfs',
    steps,
    preconditions: [
      'The staging root is host-owned, canonicalized, and protected against symlink substitution before execution.',
      'The destination staging directory does not already exist; do not overwrite a prior run.',
      'Each copy is verified against the recorded byte size and SHA-256 before BDFS is invoked.',
      'The BDFS workspace name passes the same strict single-component validation as PR #297; keep host-side validation until that PR is independently reviewed and merged.',
      'The BDFS overlay backend and kernel overlayfs support are available.',
      'An operator separately approves directory creation, artifact copies, bind mounts, and overlay mounts.',
    ],
    requiresExplicitExecution: true,
    requiresPrivilegedOperations: true,
  }
}

function createRunKey(runId: string): string {
  // Small deterministic path key; the opaque run ID itself is never used as a path.
  let hash = 2166136261
  for (let index = 0; index < runId.length; index++) {
    hash ^= runId.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
