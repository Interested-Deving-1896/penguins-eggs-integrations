# Generation Migration Engine (GME)

## Purpose

This repository provides a reusable, generation-neutral GME planning library and versioned adapter contract for the penguins-eggs and oa-tools generations. It is a shared engine component, not a replacement for either product's host lifecycle or product-specific migration policy.

## Responsibility split

- **This repository:** adapter descriptor schema, read-only discovery, compatibility evaluation, deterministic plan construction, adapter contract tests, and reusable bounded transformations as separately reviewed.
- **penguins-eggs / oa-tools host:** generation identity, product semantics, migration orchestration, conflict policy, authorization, worktree/branch management, application of approved transformations, rollback, and final product validation.
- **FSA:** repository-level orchestration, branches, pull requests, CI and evidence. FSA is not a runtime plugin loader.
- **BDFS:** a separate consumer through a separately governed adapter.

## Current implementation

The src/gme module provides compact planner-input validation, read-only adapter discovery, deterministic capability-level plans, and explicit classifications: portable, adaptation-required, conditional, manual, and unsupported. Its input schema is schemas/gme-planner-adapter.schema.json. The richer registration contract and metadata-only validator live in src/gme-adapter and schemas/gme-adapter.schema.json.

The planner never imports an adapter entrypoint. executionAllowed is always false; a ready plan means ready for host review, not permission to run.

## Migration direction and back-porting

The direction is explicit: legacy-to-modern or modern-to-legacy. A back-port is not presumed to be an inverse migration. If the target generation cannot represent a capability faithfully, the adapter must declare it partial or unavailable. The planner reports this rather than silently dropping or approximating behaviour.

## Safety contract

Discovery and planning are read-only. This package does not execute adapter code, run shell commands, access the filesystem, write repositories or remotes, publish artifacts, sign, deploy, dispatch privileged workflows, or mutate live systems.

Future execution support must be a separate host-controlled layer with least-privilege permissions, isolated workspaces, dry-run diffs, provenance, conflict reporting, rollback/compensation, and affirmative authorization.

## Consumer integration

Consumers should pin an immutable commit or release, validate descriptors against the published schema, pass immutable source and target revisions, and persist the complete plan/evidence with their migration record. Do not rely on a floating branch for reproducible migrations.

## Registration-to-planner bridge

`toGmePlannerDescriptor` converts a validated rich registration descriptor into the compact planner input. It is a deterministic, pure metadata transformation; it does not load the declared entrypoint or execute adapter code.

The host must supply `adapterVersion` and `idempotent` explicitly because those facts are not represented by the rich registration contract. Missing values are rejected rather than inferred. Required dependencies are attached to each mapped capability; optional dependencies are not treated as blockers. Forward/backport directions map explicitly to legacy-to-modern/modern-to-legacy.

Side effects map conservatively: privileged operations become `system-mutation`; repository/network/publication/signing/deployment effects become `external-write`; filesystem writes become `workspace-write`; an empty effect list becomes `read-only`. When multiple effects exist, the strongest classification wins. Any transformation with a semantic-loss value other than `none` downgrades non-unavailable capabilities to `partial` and emits a warning. Explicit-execution policy and incomplete rollback support also produce warnings.

The bridge does not infer generation compatibility from version strings, map rollback into execution capability, or authorize migration. Planner output still has `executionAllowed: false`; the consuming host owns all authorization and execution decisions.

## First product-source evidence: distribution inventory

The initial oa-tools / penguins-eggs evidence inventory is registered at `schemas/adapters/oa-tools-penguins-eggs-distribution.json`. Its source fixture captures `oa-tools/coa/brain.d/index.yaml`, where distribution IDs and aliases select a family-specific `.bash.tmpl` profile. Its target fixture captures `penguins-eggs/conf/derivatives.yaml`, where derivative IDs map to `distroLike`, package `family`, and aliases.

These structures overlap only at distribution identity/family classification. They are not isomorphic: the oa-tools template selector has no direct target field, while the target's distroLike/family model is not fully represented in the source index. The descriptor therefore marks identity resolution `partial`, records the transformation as `conditional` semantic loss, and marks remaster execution-plan translation `unavailable`.

The fixture tests parse both real configuration shapes and assert the mismatch rather than inventing a one-to-one mapping. This is an evidence-backed inventory and planning registration, not an executable adapter or a completed product migration. A future transformation needs an explicit reviewed mapping table, collision/alias policy, and source/target validation before it can be considered portable.


## GUI generation protocol inventory

The experimental registration at `schemas/adapters/eggs-gui-penguins-gui-protocol.json` records the observed interface gap between `Interested-Deving-1896/eggs-gui` and `Interested-Deving-1896/penguins-gui`.

The inspected `eggs-gui` contract (`proto/eggs-gui.json`) exposes JSON-RPC 2.0 methods through a Unix-domain-socket daemon. Its output stream uses `stream.output` notifications carrying text lines and an optional stderr flag; the inspected notification shape has no run identifier or sequence number. The inspected `eggs.produce` result reports an exit code rather than a normalized artifact manifest.

The inspected `penguins-gui` contract uses the versioned `penguins/v1` request/event/result model. Requests carry a request ID and tool/operation/options tuple. Progress events require run correlation, sequence, timestamp, tool version, operation, and state. Successful results require an artifact array with paths and optional size/SHA-256 evidence.

The two contracts therefore share operational intent but are not wire-compatible. The inventory marks operation requests and progress as partial, and artifact results and configuration mutation as unavailable. A host-owned bridge would need explicit operation mappings, request/run correlation, event sequencing and state derivation, artifact discovery/provenance, validation, and a separately reviewed authorization design. In particular, eggs-gui configuration writes and privileged setup methods must not be mapped implicitly.

This contribution is metadata-only: it does not implement a daemon client, invoke either GUI, translate commands, perform configuration writes, or grant execution authority. Its fixture and tests assert the observed incompatibilities so future work cannot accidentally claim protocol equivalence.


## Package build and repository-index lifecycle inventory

The experimental registration at `schemas/adapters/oa-tools-penguins-eggs-package-pipeline.json` compares the inspected `oa-tools/main` tree with `penguins-eggs/all-features`. The source tree contains shared repository automation and mirror helpers, including `scripts/mirror-rpm.sh` and `scripts/mirror-pypi.sh`, but the inspected source revision has no dedicated package-build workflow or packaging directory. Those shared helpers are not evidence of product package-build parity.

The target generation has a dedicated manual package-build workflow at `.github/workflows/0-build-publish-packages.yaml`. The inspected workflow builds Alpine, Arch, and Debian packages, uploads build artifacts, and consumes GPG signing inputs. The target tree also contains package definitions for Manjaro, RPM, Gentoo, and ChromiumOS. A separate manual workflow, `.github/workflows/1-reindex-repository.yaml`, connects to a remote host, works under `/var/www/html/repos`, and regenerates Debian, RPM, Arch, and Manjaro repository metadata using signing inputs.

The descriptor marks package build, repository indexing, and package signing unavailable in the inspected source generation. This is deliberately narrower than claiming that oa-tools has no package-related functionality anywhere: it records only the absence of a matching package lifecycle contract in the inspected `main` tree. Shared mirror scripts are separately recorded so they cannot be mistaken for build/index parity.

This inventory is metadata-only. It does not invoke workflows, access signing secrets, build packages, connect to the repository host, rewrite package metadata, publish artifacts, or mutate either product repository. Any future implementation must define a host-owned build contract, artifact provenance and checksums, signing-key custody, repository layout, index validation, rollback/retention, and explicit authorization for publication and remote writes. The target reindex workflow's remote mutation must never be inferred as safe or automatically portable.


## Produce artifact provenance inventory

The experimental registration at `schemas/adapters/penguins-eggs-produce-artifact-contract.json` records the inspected `penguins-eggs/all-features/src/commands/produce.ts` command surface against the `penguins/v1` result contract. The command exposes ISO production plus optional recovery ISO derivation, SBOM/audit outputs, Incus/LXC export, and an explicit Incus remote-publication path. The flags and implementation are evidence of possible output paths, not proof that any particular output exists for a given invocation.

The earlier eggs-gui protocol inventory found that its `eggs.produce` result reports an exit code, whereas the penguins-gui result schema requires an artifact array. An exit code cannot establish artifact identity, completeness, provenance, or integrity. The descriptor therefore marks ISO discovery and provenance partial, and remote publication unavailable. It does not claim a stable normalized artifact manifest exists in the inspected product command.

A host-owned bridge must discover outputs after a run, correlate them to a run ID, classify artifact kinds, validate paths without following unsafe links, and compute size and SHA-256 evidence. It must define how partial outputs and failed runs are represented. Publication, signing, Incus/LXC export, and privileged remaster execution remain distinct operations requiring their own authorization; they must not be inferred from an artifact-result translation.

This contribution is metadata-only. It does not invoke `eggs produce`, dispatch workflows, access secrets, build images, publish artifacts, or modify either product repository. The fixture is a source inspection record, not a runtime-generated artifact manifest.


## BDFS artifact-staging boundary inventory

The experimental registration at `schemas/adapters/penguins-eggs-bdfs-artifact-staging.json` compares Penguins-Eggs artifact outputs with the inspected `btrfs-dwarfs-framework/main` workspace interfaces. BDFS provides `bdfs dev create` with BTRFS, overlay, and DwarFS backends, managed workspace metadata under `BDFS_STATE_DIR` (default `/var/lib/bdfs/dev`), and `bdfs dev demote` to create a DwarFS archive. The inspected devcontainer integration also provides container-oriented snapshot/export/import helpers with an explicit export output path.

These are meaningful filesystem lifecycle primitives, but they do not yet establish a safe generic single-file artifact-ingestion API for a Penguins-Eggs ISO, SBOM, or audit output. The BTRFS backend requires a BTRFS source filesystem; the overlay backend mounts a read-only lower layer and writable upper layer; DwarFS demotion uses `mkdwarfs` and may drop the workspace unless `--keep` is supplied. Optional OSTree commit/publish operations can write repository state and deploy an image. These operations are not equivalent to copying a validated artifact into an isolated archive workspace.

The descriptor therefore marks workspace staging partial and generic single-file import plus integrity-manifest equivalence unavailable. The DwarFS backend accepts a DwarFS image (or a directory containing one) and mounts it read-only with a writable upper layer; it does not provide generic ISO-file import. BTRFS and overlay require directory sources, and overlay creates mounts. A further safety finding in the inspected `main` branch is that workspace names are interpolated into `BDFS_STATE_DIR` paths without path-component validation; create writes metadata before backend setup and drop recursively removes the computed workspace directory. Until the separate [BDFS workspace-name hardening PR #297](https://github.com/Interested-Deving-1896/btrfs-dwarfs-framework/pull/297) is reviewed and merged, a host must generate or validate a strict single-component workspace name and must not pass untrusted names. Before implementing an adapter, the host must define a dedicated staging root, single-file/directory semantics, collision policy, symlink and path traversal controls, size limits, read-only source guarantees, provenance, SHA-256 verification, and cleanup/rollback. Privileged mounts, workspace deletion, demotion, OSTree publication/deployment, and IPFS pinning remain separate, explicitly authorized operations.

This inventory is inspection-only. No BDFS workspace was created, no mounts or demotion were performed, and no artifact was copied or published. It narrows the next implementation step to a host-owned staging API plus fixture-backed path-safety and integrity tests rather than prematurely adding an executable adapter.
