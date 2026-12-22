import { strict as assert } from 'node:assert'
import { describe, it } from 'mocha'
import { buildBdfsArtifactStagingPlan } from '../../src/artifacts/bdfs-staging-plan.js'
import type { PenguinsEggsArtifactManifest } from '../../src/artifacts/penguins-eggs.js'

const manifest: PenguinsEggsArtifactManifest = {
  schemaVersion: '1.0.0',
  runId: 'host supplied / opaque run id',
  artifacts: [{
    kind: 'iso',
    path: '/trusted/snapshots/system.iso',
    sourcePath: '/trusted/snapshots/system.iso',
    sizeBytes: 1234,
    sha256: 'a'.repeat(64),
  }],
}

describe('BDFS artifact staging plan builder', () => {
  it('creates a deterministic, non-executing overlay staging plan', () => {
    const options = {
      manifest,
      stagingRoot: '/srv/eggs-staging',
      workspaceName: 'eggs-run-01',
    }
    const plan = buildBdfsArtifactStagingPlan(options)

    assert.equal(plan.backend, 'overlay')
    assert.equal(plan.executable, 'bdfs')
    assert.equal(plan.requiresExplicitExecution, true)
    assert.equal(plan.requiresPrivilegedOperations, true)
    assert.equal(plan.steps.length, 3)
    assert.equal(plan.steps[0].type, 'create-staging-directory')
    assert.equal(plan.steps[1].type, 'copy-and-verify')
    assert.equal(plan.steps[2].type, 'create-overlay-workspace')
    if (plan.steps[1].type === 'copy-and-verify') {
      assert.equal(plan.steps[1].expectedSizeBytes, 1234)
      assert.equal(plan.steps[1].expectedSha256, 'a'.repeat(64))
      assert.match(plan.steps[1].destinationPath, /artifact-0001-aaaaaaaaaaaa$/)
    }
    if (plan.steps[2].type === 'create-overlay-workspace') {
      assert.deepEqual(plan.steps[2].argv, [
        'dev', 'create', '--name', 'eggs-run-01',
        '--source', plan.stagingDirectory, '--backend', 'overlay',
      ])
    }
    assert.equal(
      plan.stagingDirectory,
      buildBdfsArtifactStagingPlan(options).stagingDirectory,
    )
  })

  it('rejects traversal, absolute paths, whitespace, and overlong workspace names', () => {
    for (const workspaceName of ['../escape', '/tmp/escape', 'two words', 'a'.repeat(65), '.', '..']) {
      assert.throws(
        () => buildBdfsArtifactStagingPlan({ manifest, stagingRoot: '/srv/stage', workspaceName }),
        /workspaceName/,
      )
    }
  })

  it('rejects filesystem roots and relative staging roots', () => {
    assert.throws(
      () => buildBdfsArtifactStagingPlan({ manifest, stagingRoot: '/', workspaceName: 'safe' }),
      /filesystem root/,
    )
    assert.throws(
      () => buildBdfsArtifactStagingPlan({ manifest, stagingRoot: 'relative/stage', workspaceName: 'safe' }),
      /absolute/,
    )
  })

  it('rejects empty manifests and malformed artifact evidence', () => {
    assert.throws(
      () => buildBdfsArtifactStagingPlan({
        manifest: { ...manifest, artifacts: [] },
        stagingRoot: '/srv/stage',
        workspaceName: 'safe',
      }),
      /At least one verified artifact/,
    )
    assert.throws(
      () => buildBdfsArtifactStagingPlan({
        manifest: {
          ...manifest,
          artifacts: [{ ...manifest.artifacts[0], sha256: 'bad' }],
        },
        stagingRoot: '/srv/stage',
        workspaceName: 'safe',
      }),
      /SHA-256/,
    )
  })
})
