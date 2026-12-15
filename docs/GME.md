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
