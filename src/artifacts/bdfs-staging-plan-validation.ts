import path from 'node:path'
import type { BdfsArtifactStagingPlan } from './bdfs-staging-plan.js'

export interface BdfsArtifactStagingPlanValidation {
  valid: boolean
  errors: string[]
}

/**
 * Audit an untrusted or persisted dry-run plan before it is presented for
 * operator approval. This is structural validation only: it performs no
 * filesystem access, command execution, authorization, or BDFS operation.
 */
export function validateBdfsArtifactStagingPlan(
  value: unknown,
): BdfsArtifactStagingPlanValidation {
  const errors: string[] = []
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { valid: false, errors: ['plan must be an object'] }
  }

  const plan = value as Partial<BdfsArtifactStagingPlan>
  if (plan.schemaVersion !== '1.0.0') errors.push('schemaVersion must be 1.0.0')
  if (typeof plan.runId !== 'string' || plan.runId.trim() === '') errors.push('runId must be non-empty')
  if (typeof plan.workspaceName !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(plan.workspaceName)) {
    errors.push('workspaceName must be a safe 1-64 character path component')
  }
  if (typeof plan.stagingDirectory !== 'string' ||
      !path.isAbsolute(plan.stagingDirectory) ||
      path.resolve(plan.stagingDirectory) !== plan.stagingDirectory ||
      plan.stagingDirectory === path.parse(plan.stagingDirectory).root) {
    errors.push('stagingDirectory must be an absolute, canonical, non-root path')
  }
  if (plan.backend !== 'overlay') errors.push('backend must be overlay')
  if (plan.executable !== 'bdfs') errors.push('executable must be bdfs')
  if (plan.requiresExplicitExecution !== true) errors.push('explicit execution approval must be required')
  if (plan.requiresPrivilegedOperations !== true) errors.push('privileged operations must remain explicitly gated')
  if (!Array.isArray(plan.preconditions) || plan.preconditions.length === 0 ||
      plan.preconditions.some(item => typeof item !== 'string' || item.trim() === '')) {
    errors.push('preconditions must be a non-empty array of non-empty strings')
  }

  if (!Array.isArray(plan.steps) || plan.steps.length < 3) {
    errors.push('steps must contain directory creation, at least one copy, and workspace creation')
    return { valid: false, errors }
  }

  const first = plan.steps[0]
  if (!first || first.type !== 'create-staging-directory' ||
      first.path !== plan.stagingDirectory) {
    errors.push('the first step must create exactly the declared stagingDirectory')
  }

  const last = plan.steps[plan.steps.length - 1]
  const expectedArgv = [
    'dev', 'create', '--name', plan.workspaceName,
    '--source', plan.stagingDirectory, '--backend', 'overlay',
  ]
  if (!last || last.type !== 'create-overlay-workspace' ||
      !Array.isArray(last.argv) ||
      last.argv.length !== expectedArgv.length ||
      last.argv.some((arg, index) => arg !== expectedArgv[index])) {
    errors.push('the final step must use the fixed BDFS argv for this plan')
  }

  const destinations = new Set<string>()
  for (const [index, step] of plan.steps.slice(1, -1).entries()) {
    if (!step || step.type !== 'copy-and-verify') {
      errors.push(`step ${index + 1} must be a copy-and-verify step`)
      continue
    }
    if (typeof step.sourcePath !== 'string' ||
        !path.isAbsolute(step.sourcePath) ||
        path.resolve(step.sourcePath) !== step.sourcePath) {
      errors.push(`copy step ${index + 1} sourcePath must be absolute and canonical`)
    }
    if (typeof step.destinationPath !== 'string' ||
        !path.isAbsolute(step.destinationPath) ||
        path.resolve(step.destinationPath) !== step.destinationPath) {
      errors.push(`copy step ${index + 1} destinationPath must be absolute and canonical`)
    } else if (typeof plan.stagingDirectory === 'string') {
      const relative = path.relative(plan.stagingDirectory, step.destinationPath)
      if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
        errors.push(`copy step ${index + 1} destinationPath must be a child of stagingDirectory`)
      }
      if (destinations.has(step.destinationPath)) {
        errors.push(`copy step ${index + 1} destinationPath must be unique`)
      }
      destinations.add(step.destinationPath)
    }
    if (!Number.isSafeInteger(step.expectedSizeBytes) || step.expectedSizeBytes < 0) {
      errors.push(`copy step ${index + 1} expectedSizeBytes must be a non-negative safe integer`)
    }
    if (typeof step.expectedSha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(step.expectedSha256)) {
      errors.push(`copy step ${index + 1} expectedSha256 must be lowercase SHA-256 hex`)
    }
  }

  return { valid: errors.length === 0, errors }
}
