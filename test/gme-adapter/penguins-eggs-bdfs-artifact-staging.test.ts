import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { describe, it } from 'mocha'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from '../../src/gme-adapter/index.js'

const evidence = JSON.parse(readFileSync('fixtures/gme/artifacts/bdfs-workspace-staging-contract.json', 'utf8'))
const descriptor = JSON.parse(readFileSync('schemas/adapters/penguins-eggs-bdfs-artifact-staging.json', 'utf8'))

describe('Penguins-Eggs to BDFS artifact staging inventory', () => {
  it('registers a valid metadata-only descriptor with no execution authority', () => {
    assert.deepEqual(validateGmeAdapterDescriptor(descriptor), { valid: true, errors: [] })
    const planner = toGmePlannerDescriptor(descriptor, { adapterVersion: '0.1.0', idempotent: true })
    assert.equal(planner.descriptor.sideEffects, 'read-only')
    assert.equal(planner.descriptor.dryRun, true)
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'artifact.workspace-staging')?.semanticLevel, 'partial')
    assert.equal(planner.descriptor.capabilities.find((c: { id: string; semanticLevel?: string }) => c.id === 'artifact.single-file-import')?.semanticLevel, 'unavailable')
  })

  it('records the BDFS workspace CLI and DwarFS lifecycle without claiming a generic import API', () => {
    assert.deepEqual(evidence.source.workspaceCli.backends, ['btrfs', 'overlay', 'dwarfs'])
    assert.equal(evidence.source.workspaceCli.stateDirectoryDefault, '/var/lib/bdfs/dev')
    assert.equal(evidence.source.workspaceCli.dropCanDeleteWorkspace, true)
    assert.equal(evidence.source.devcontainerIntegration.exportRequiresExplicitOutputPath, true)
    assert.equal(evidence.comparison.genericSingleFileArtifactImport, 'not-established')
    assert.equal(evidence.comparison.safeArtifactStagingApi, 'not-established')
  })

  it('keeps destructive and privileged workspace lifecycle operations outside metadata discovery', () => {
    assert.equal(evidence.source.workspaceCli.publishCanDeployOstree, true)
    assert.equal(evidence.source.workspaceLifecycle.overlayBackendUsesMountAndOverlayfs, true)
    assert.equal(evidence.source.workspaceLifecycle.dwarfsBackendAcceptsDwarfsImageFile, true)
    assert.equal(evidence.source.workspaceLifecycle.dwarfsBackendMountsImageReadOnly, true)
    assert.equal(evidence.source.workspaceCli.workspaceNameSafety.validationInInspectedMain, 'not-present')
    assert.equal(evidence.source.workspaceCli.workspaceNameSafety.createWritesMetadataBeforeBackendCreate, true)
    assert.equal(evidence.source.workspaceCli.workspaceNameSafety.dropUsesRecursiveRemoval, true)
    assert.equal(evidence.source.workspaceCli.workspaceNameSafety.untrustedNamesMayEscapeStateRoot, true)
    assert.equal(evidence.safety.workspaceCreated, false)
    assert.equal(evidence.safety.mountsPerformed, false)
    assert.equal(evidence.safety.demotionPerformed, false)
    assert.equal(descriptor.safety.execution, 'never')
    assert.deepEqual(descriptor.safety.sideEffects, [])
  })

  it('requires explicit provenance and filesystem safety controls before a future adapter', () => {
    const transformation = descriptor.transformations.find((item: { id: string }) => item.id === 'artifact-to-bdfs-workspace')
    assert.equal(transformation.semanticLoss, 'unknown')
    assert.match(transformation.notes, /symlink/)
    assert.match(transformation.notes, /SHA-256/)
    assert.match(transformation.notes, /cleanup/)
  })
})
