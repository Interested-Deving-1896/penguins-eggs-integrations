import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'

const evidence = JSON.parse(readFileSync('fixtures/gme/artifacts/gui-run-correlation-audit.json', 'utf8'))
const schema = JSON.parse(readFileSync('schemas/gui-run-correlation-audit.schema.json', 'utf8'))

describe('GUI run-correlation and artifact-provenance audit', () => {
  it('records the source baselines and both GUI projects', () => {
    assert.equal(schema.title, 'Penguins-Eggs GUI Run Correlation Audit')
    assert.deepEqual(evidence.projects.map((p: { id: string }) => p.id), ['eggs-gui', 'penguins-gui'])
    assert.equal(evidence.sources.length, 2)
  })

  it('captures the eggs-gui documentation/implementation taskId mismatch', () => {
    const project = evidence.projects.find((p: { id: string }) => p.id === 'eggs-gui')
    assert.deepEqual(project.documentedResultFields, ['taskId', 'exitCode'])
    assert.deepEqual(project.observedResultFields, ['exitCode'])
    assert.equal(project.streamCorrelationField, null)
    assert.equal(project.artifactManifest, false)
  })

  it('does not treat the standalone GUI newest-ISO lookup as a manifest', () => {
    const project = evidence.projects.find((p: { id: string }) => p.id === 'penguins-gui')
    assert.equal(project.artifactDiscovery, 'newest-iso-in-home-eggs')
    assert.equal(project.artifactManagementScope, 'outside-initial-prototype')
    assert.equal(project.artifactManifest, false)
  })

  it('keeps automatic artifact handoff disabled until host-verifiable provenance exists', () => {
    assert.equal(evidence.integrationGate.automaticArtifactHandoff, false)
    assert.equal(evidence.integrationGate.executionPerformed, false)
    assert.ok(evidence.integrationGate.required.includes('runId'))
    assert.ok(evidence.integrationGate.required.includes('artifact.sha256'))
    assert.ok(evidence.integrationGate.hostMustEnforce.includes('allowedRoots'))
  })
})
