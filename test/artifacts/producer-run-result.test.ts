import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import {
  adaptLegacyEggsGuiResult,
  isProducerRunResult,
} from '../../src/artifacts/producer-run-result.js'

const fixture = JSON.parse(readFileSync('fixtures/gme/artifacts/producer-run-result.json', 'utf8'))

describe('producer run result contract', () => {
  it('accepts the versioned structured result fixture', () => {
    assert.equal(isProducerRunResult(fixture), true)
    assert.equal(fixture.terminalStatus, 'partial')
    assert.equal(fixture.artifacts[0].verification, 'pending-verification')
  })

  it('rejects verified artifacts without size and digest evidence', () => {
    const invalid = structuredClone(fixture)
    invalid.artifacts[0].verification = 'verified'
    assert.equal(isProducerRunResult(invalid), false)
  })

  it('rejects missing immutable run correlation and malformed timestamps', () => {
    const missingRun = { ...fixture, runId: '' }
    assert.equal(isProducerRunResult(missingRun), false)
    const badTime = { ...fixture, process: { ...fixture.process, completedAt: 'later' } }
    assert.equal(isProducerRunResult(badTime), false)
  })

  it('adapts legacy eggs-gui exitCode without inventing correlation or artifacts', () => {
    const adapted = adaptLegacyEggsGuiResult({ exitCode: 0 })
    assert.equal(adapted.compatibility, 'legacy-incomplete')
    assert.equal(adapted.requestId, null)
    assert.equal(adapted.runId, null)
    assert.deepEqual(adapted.artifacts, [])
    assert.equal(adapted.automaticArtifactHandoff, false)
    assert.ok(adapted.limitations.some((item: string) => item.includes('does not return taskId')))
  })

  it('preserves only host-supplied identifiers in the compatibility bridge', () => {
    const adapted = adaptLegacyEggsGuiResult(
      { exitCode: 17 },
      { requestId: 'req-1', runId: 'run-1' },
    )
    assert.equal(adapted.observedExitCode, 17)
    assert.equal(adapted.requestId, 'req-1')
    assert.equal(adapted.runId, 'run-1')
    assert.deepEqual(adapted.artifacts, [])
  })

  it('rejects malformed legacy exit results', () => {
    assert.throws(() => adaptLegacyEggsGuiResult({ exitCode: '0' }), /safe integer/)
    assert.throws(() => adaptLegacyEggsGuiResult(null), /safe integer/)
  })
})
