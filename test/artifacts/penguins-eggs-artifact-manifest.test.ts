import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'mocha'
import { buildPenguinsEggsArtifactManifest } from '../../src/artifacts/index.js'

async function withTempDir(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(path.join(tmpdir(), 'eggs-artifacts-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

describe('Penguins-Eggs verified artifact manifest builder', () => {
  it('builds a deterministic manifest from explicit in-root paths and host run ID', async () => {
    await withTempDir(async root => {
      const output = path.join(root, 'output')
      await mkdir(output)
      const iso = path.join(output, 'system.iso')
      const bytes = Buffer.from('synthetic ISO fixture')
      await writeFile(iso, bytes)

      const manifest = await buildPenguinsEggsArtifactManifest({
        runId: 'host-run-0001',
        allowedRoots: [output],
        artifacts: [{ kind: 'iso', path: iso }],
        maxArtifactBytes: 1024,
      })

      assert.equal(manifest.schemaVersion, '1.0.0')
      assert.equal(manifest.runId, 'host-run-0001')
      assert.equal(manifest.artifacts.length, 1)
      assert.equal(manifest.artifacts[0].path, iso)
      assert.equal(manifest.artifacts[0].sourcePath, iso)
      assert.equal(manifest.artifacts[0].sizeBytes, bytes.length)
      assert.equal(manifest.artifacts[0].sha256, createHash('sha256').update(bytes).digest('hex'))
    })
  })

  it('resolves an Eggs-style symlink only when its target remains inside an allowed root', async () => {
    await withTempDir(async root => {
      const output = path.join(root, 'output')
      await mkdir(output)
      const actual = path.join(output, 'mnt', 'iso')
      await mkdir(actual, { recursive: true })
      const target = path.join(actual, 'system.iso')
      const alias = path.join(output, 'system.iso')
      await writeFile(target, 'iso bytes')
      await symlink(target, alias)

      const manifest = await buildPenguinsEggsArtifactManifest({
        runId: 'host-run-symlink',
        allowedRoots: [output],
        artifacts: [{ kind: 'iso', path: alias }],
        maxArtifactBytes: 1024,
      })

      assert.equal(manifest.artifacts[0].path, target)
      assert.equal(manifest.artifacts[0].sourcePath, alias)
    })
  })

  it('sorts records by canonical path independently of caller order', async () => {
    await withTempDir(async root => {
      const output = path.join(root, 'output')
      await mkdir(output)
      const zed = path.join(output, 'z.iso')
      const alpha = path.join(output, 'a.json')
      await writeFile(zed, 'z')
      await writeFile(alpha, 'a')

      const manifest = await buildPenguinsEggsArtifactManifest({
        runId: 'host-run-sorted',
        allowedRoots: [output],
        artifacts: [
          { kind: 'iso', path: zed },
          { kind: 'other', path: alpha },
        ],
        maxArtifactBytes: 1024,
      })

      assert.deepEqual(manifest.artifacts.map(item => item.path), [alpha, zed])
    })
  })

  it('rejects symlink targets outside the explicitly allowed roots', async () => {
    await withTempDir(async root => {
      const allowed = path.join(root, 'allowed')
      const outside = path.join(root, 'outside')
      await mkdir(allowed)
      await mkdir(outside)
      const target = path.join(outside, 'secret.iso')
      const alias = path.join(allowed, 'escape.iso')
      await writeFile(target, 'not allowed')
      await symlink(target, alias)

      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          runId: 'host-run-escape',
          allowedRoots: [allowed],
          artifacts: [{ kind: 'iso', path: alias }],
          maxArtifactBytes: 1024,
        }),
        /outside the allowed roots/,
      )
    })
  })

  it('rejects directories, missing paths, relative paths, duplicates, and oversized files', async () => {
    await withTempDir(async root => {
      const output = path.join(root, 'output')
      await mkdir(output)
      const file = path.join(output, 'report.json')
      const directory = path.join(output, 'folder')
      await writeFile(file, '12345')
      await mkdir(directory)
      const base = {
        runId: 'host-run-invalid',
        allowedRoots: [output],
        maxArtifactBytes: 4,
      }

      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          ...base,
          artifacts: [{ kind: 'other', path: directory }],
        }),
        /not a regular file/,
      )
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          ...base,
          artifacts: [{ kind: 'other', path: path.join(output, 'missing.json') }],
        }),
      )
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          ...base,
          artifacts: [{ kind: 'other', path: 'relative.json' }],
        }),
        /absolute path/,
      )
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          ...base,
          maxArtifactBytes: 10,
          artifacts: [{ kind: 'other', path: file }, { kind: 'sbom', path: file }],
        }),
        /Duplicate artifact path/,
      )
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          ...base,
          artifacts: [{ kind: 'other', path: file }],
        }),
        /exceeds maxArtifactBytes/,
      )
    })
  })

  it('allows an empty result but never invents a run ID or output root', async () => {
    await withTempDir(async root => {
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          runId: '',
          allowedRoots: [root],
          artifacts: [],
          maxArtifactBytes: 10,
        }),
        /runId/,
      )
      await assert.rejects(
        buildPenguinsEggsArtifactManifest({
          runId: 'host-run-empty',
          allowedRoots: [],
          artifacts: [],
          maxArtifactBytes: 10,
        }),
        /allowed root/,
      )
      const manifest = await buildPenguinsEggsArtifactManifest({
        runId: 'host-run-empty',
        allowedRoots: [root],
        artifacts: [],
        maxArtifactBytes: 10,
      })
      assert.deepEqual(manifest.artifacts, [])
    })
  })
})
