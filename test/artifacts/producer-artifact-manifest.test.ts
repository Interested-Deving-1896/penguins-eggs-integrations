import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'mocha'
import { buildProducerArtifactManifest } from '../../src/artifacts/producer-artifact-manifest.js'
import type { ProducerRunResult } from '../../src/artifacts/producer-run-result.js'

async function withTempDir(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(path.join(tmpdir(), 'producer-artifacts-'))
  try { await run(root) } finally { await rm(root, { recursive: true, force: true }) }
}
function makeResult(file: string, bytes: Buffer): ProducerRunResult {
  return {
    schemaVersion: '1.0.0', requestId: 'request-1', runId: 'run-1', producer: 'penguins-eggs-cli',
    terminalStatus: 'succeeded',
    process: { exitCode: 0, startedAt: '2026-12-24T10:00:00.000Z', completedAt: '2026-12-24T10:01:00.000Z' },
    postProcessingStatus: 'completed',
    artifacts: [{ kind: 'iso', path: file, producer: 'penguins-eggs-cli', verification: 'pending-verification', sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }],
    optionalSteps: [], warnings: [],
  }
}
describe('producer result to verified artifact manifest bridge', () => {
  it('re-hashes explicit producer artifacts and preserves host run ID', async () => withTempDir(async root => {
    const file = path.join(root, 'system.iso'), bytes = Buffer.from('synthetic ISO payload')
    await writeFile(file, bytes)
    const manifest = await buildProducerArtifactManifest({ result: makeResult(file, bytes), allowedRoots: [root], maxArtifactBytes: 1024 })
    assert.equal(manifest.runId, 'run-1')
    assert.equal(manifest.artifacts[0].sha256, createHash('sha256').update(bytes).digest('hex'))
    assert.equal(manifest.artifacts[0].sizeBytes, bytes.length)
  })))
  it('rejects producer size and digest claims that differ from host observations', async () => withTempDir(async root => {
    const file = path.join(root, 'system.iso'), bytes = Buffer.from('actual bytes')
    await writeFile(file, bytes)
    const base = makeResult(file, bytes)
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, artifacts: [{ ...base.artifacts[0], sha256: '0'.repeat(64) }] }, allowedRoots: [root], maxArtifactBytes: 1024 }), /SHA-256 does not match/)
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, artifacts: [{ ...base.artifacts[0], sizeBytes: 1 }] }, allowedRoots: [root], maxArtifactBytes: 1024 }), /size does not match/)
  }))
  it('rejects failed, cancelled, and inconsistent succeeded runs', async () => withTempDir(async root => {
    const file = path.join(root, 'system.iso'), bytes = Buffer.from('bytes')
    await writeFile(file, bytes)
    const base = makeResult(file, bytes)
    for (const terminalStatus of ['failed', 'cancelled'] as const) {
      await assert.rejects(buildProducerArtifactManifest({ result: { ...base, terminalStatus }, allowedRoots: [root], maxArtifactBytes: 1024 }), /Cannot create an artifact handoff/)
    }
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, process: { ...base.process, exitCode: 2 } }, allowedRoots: [root], maxArtifactBytes: 1024 }), /must have exitCode 0/)
  }))
  it('rejects failed verification and producer identity mismatch', async () => withTempDir(async root => {
    const file = path.join(root, 'system.iso'), bytes = Buffer.from('bytes')
    await writeFile(file, bytes)
    const base = makeResult(file, bytes)
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, artifacts: [{ ...base.artifacts[0], verification: 'failed-verification' }] }, allowedRoots: [root], maxArtifactBytes: 1024 }), /marked artifact verification as failed/)
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, artifacts: [{ ...base.artifacts[0], producer: 'other' }] }, allowedRoots: [root], maxArtifactBytes: 1024 }), /producer identity does not match/)
  }))
  it('rejects malformed results and paths outside allowlisted roots', async () => withTempDir(async root => {
    const allowed = path.join(root, 'allowed'), outside = path.join(root, 'outside.iso'), bytes = Buffer.from('bytes')
    await mkdir(allowed); await writeFile(outside, bytes)
    const base = makeResult(outside, bytes)
    await assert.rejects(buildProducerArtifactManifest({ result: { ...base, runId: '' }, allowedRoots: [allowed], maxArtifactBytes: 1024 }), /does not satisfy schema/)
    await assert.rejects(buildProducerArtifactManifest({ result: base, allowedRoots: [allowed], maxArtifactBytes: 1024 }), /outside the allowed roots/)
  }))
})
