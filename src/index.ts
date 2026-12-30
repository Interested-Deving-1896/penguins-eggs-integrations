/**
 * penguins-eggs-integrations
 *
 * Integration plugins and shared generation migration planning.
 *
 * Usage:
 *   import { LfsTracker } from 'penguins-eggs-integrations/distribution'
 *   import { createMigrationPlan } from 'penguins-eggs-integrations/gme'
 */
export {
  LfsTracker, loadLfsConfig, saveLfsConfig, lfsAfterProduce, OpengistSharing,
} from './distribution/index.js'
export type { ILfsConfig } from './distribution/index.js'
export {
  BrigPublisher, loadIpfsConfig, saveIpfsConfig, LfsIpfsSetup, IpgitRemote,
} from './decentralized/index.js'
export type { BrigPublishResult, IIpfsConfig } from './decentralized/index.js'
export {
  WardrobeMount, WardrobeBrowse, WardrobeMerge, WardrobeRead,
} from './config-management/index.js'
export type { MountOptions, GitFsBackend, MergeSource, WardrobeEntry, CostumeInfo } from './config-management/index.js'
export {
  StOutput, BtrfsSnapshot, btrfsBeforeProduce, btrfsAfterProduce,
} from './build-infra/index.js'
export type { StDescriptor, StSignResult, Snapshot } from './build-infra/index.js'
export {
  generateWorkflows, ciWorkflow, releaseWorkflow, isoTestWorkflow,
} from './dev-workflow/index.js'
export { DirDownloader } from './packaging/index.js'
export type { DirDownloadOptions } from './packaging/index.js'

// Generation Migration Engine: read-only discovery and deterministic planning.
export {
  validateAdapterDescriptor, discoverAdapters, createMigrationPlan,
} from './gme/index.js'
export type {
  MigrationDirection, SemanticLevel, MigrationDisposition, GenerationRef,
  AdapterCapability, AdapterDescriptor, MigrationRequest, PlannedCapability, MigrationPlan,
} from './gme/index.js'

// Rich declarative GME adapter registration contract (metadata-only).
export { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from './gme-adapter/index.js'
export type { GmeAdapterDescriptor, GmeDescriptorValidation, GmeAdapterMaturity, GmeMigrationDirection, GmeCapabilityEquivalence, GmeSemanticLoss, GmePlannerBridgeOptions, GmePlannerBridgeResult } from './gme-adapter/index.js'

// Read-only, host-authorized artifact manifest construction.
export { buildPenguinsEggsArtifactManifest, PENGUINS_EGGS_ARTIFACT_KINDS, buildBdfsArtifactStagingPlan } from './artifacts/index.js'
export type { PenguinsEggsArtifactKind, PenguinsEggsArtifactInput, PenguinsEggsArtifactRecord, PenguinsEggsArtifactManifest, BuildPenguinsEggsArtifactManifestOptions, BuildBdfsArtifactStagingPlanOptions, BdfsArtifactCopyStep, BdfsArtifactStagingPlan } from './artifacts/index.js'

// Versioned producer-run contract and conservative legacy GUI compatibility.
export {
  adaptLegacyEggsGuiResult,
  isProducerRunResult,
  PRODUCER_TERMINAL_STATUSES,
  PRODUCER_ARTIFACT_VERIFICATION_STATES,
} from './artifacts/index.js'
export type {
  ProducerTerminalStatus,
  ProducerArtifactVerificationState,
  ProducerRunArtifact,
  ProducerOptionalStep,
  ProducerRunResult,
  LegacyEggsGuiCompatibilityResult,
} from './artifacts/index.js'
