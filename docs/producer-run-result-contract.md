# Penguins-Eggs producer run-result contract

## Purpose

Define a versioned terminal result shared by the Eggs CLI, GUI daemon, standalone
GUI, and host-side integrations. This contract is the producer boundary for
future run-correlated artifact verification; it does not itself authorize
filesystem access, staging, BDFS operations, or publication.

## Required fields

- `schemaVersion`: explicit contract version.
- `requestId`: host-correlated request identifier, echoed by the producer.
- `runId`: immutable producer run identifier, stable across result and stream events.
- `producer`: implementation identity.
- `terminalStatus`: succeeded, failed, cancelled, or partial.
- `process`: exit code and start/completion timestamps.
- `postProcessingStatus`: separate status for optional post-processing.
- `artifacts`: only artifacts actually observed by the producer, with kind,
  absolute path, producer identity, verification state, size, and SHA-256.
- `optionalSteps`: explicit completed/skipped/failed outcomes and reasons.
- `warnings`: non-fatal observations.

Artifact metadata marked `pending-verification` is not trusted evidence. A
host must canonicalize paths, enforce allowed roots and size limits, apply its
symlink policy, read the file, and calculate/compare SHA-256 before creating a
verified artifact manifest. A producer-supplied digest is evidence to compare,
not a substitute for host verification.

## GUI stream requirements

Every progress/output notification must carry both `requestId` and `runId`.
The terminal result must use the same values. Correlation identifiers must not
be inferred from timestamps, process IDs, output ordering, or newest-file scans.
The producer must emit exactly one terminal result per accepted run, including
failed/cancelled runs.

## Legacy eggs-gui compatibility bridge

The currently inspected legacy handler returns only `exitCode`; its
notifications do not carry a run identifier. The integration adapter
`adaptLegacyEggsGuiResult` preserves the observed exit code and optional
host-supplied identifiers, but labels the result `legacy-incomplete`, returns
no artifacts, and sets `automaticArtifactHandoff: false`. It does not invent
a task ID, run ID, paths, or artifact hashes.

This bridge is intentionally a compatibility diagnostic, not an implementation
of the producer contract. It cannot make the legacy GUI satisfy the structured
contract.

## Safety boundaries

- Schema validation is structural, not cryptographic or filesystem validation.
- Do not infer artifact existence from enabled CLI flags or exit code.
- Do not scan for the newest ISO and attribute it to a run.
- Do not pass unverified producer paths directly into BDFS.
- Keep artifact manifest construction and BDFS staging as separate host-gated
  stages.
- No producer repository changes, GUI launches, Eggs execution, filesystem
  staging, BDFS workspace creation, signing, publication, or deployment are
  performed by this package contract.
