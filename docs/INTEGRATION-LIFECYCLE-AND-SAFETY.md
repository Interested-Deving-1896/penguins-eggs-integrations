# Integration lifecycle and safety contract

## Status: catalogue is not activation

This repository catalogues companion projects and contains experimental adapter
code. A project appearing in `PROJECT-CATALOG.md`, `ARCHITECTURE.md`, a plugin
directory, or a package export does **not** mean that it is installed, enabled,
supported in production, or invoked by Penguins-Eggs core.

Use the following distinct maturity states:

| State | Meaning | What it does not claim |
|---|---|---|
| `candidate` | Identified for possible use | No source review or compatibility claim |
| `source-reviewed` | Relevant source and identity inspected | No operational validation |
| `prototype` | Adapter or proof of concept exists | Not production-ready |
| `implemented` | Intended behavior has code and tests | No end-to-end deployment claim |
| `verified` | Acceptance tests passed in a declared environment | No universal compatibility claim |
| `deferred` | Deliberately held pending prerequisites | Not approved for activation |

Every integration starts with `activation: none`. Activation must be an
explicit, separate decision after its contract, permissions, compatibility,
and test evidence have been reviewed. A catalogue entry or successful package
build never changes activation.

## Lifecycle

1. **Discover** — identify the project, canonical repository, owner, license,
   source revision, supported platforms, and current maintenance state.
2. **Review** — inspect actual source, dependencies, install behavior,
   privilege requirements, network destinations, data handling, and license.
3. **Plan** — write an adapter contract, capability list, failure model,
   compatibility matrix, and reversible test plan.
4. **Approve** — obtain the approval required by the operation's privilege
   and side-effect class. Approval is scoped to the named operation and target.
5. **Execute** — run only the approved operation, in the declared environment,
   with least privilege and bounded inputs.
6. **Verify** — test outputs, signatures, integrity, cleanup, and failure paths.
7. **Report** — record source revision, environment, command/operation,
   evidence, artifacts, warnings, and unresolved issues.

Skipping a stage must be documented with a reason. Discovery and source review
are read-only by default.

## Permission and side-effect classes

| Class | Examples | Default |
|---|---|---|
| Read-only | inspect metadata, list files, validate a manifest | Allowed during discovery |
| Local user-space | create files in a disposable workspace, run unit tests | Explicitly scoped to workspace |
| Network publication | push Git/LFS/IPFS data, publish a release, upload artifacts | Disabled; explicit approval required |
| System mutation | install packages, enable services, mount FUSE/loop devices, alter boot configuration | Disabled; isolated test environment and explicit approval required |
| Destructive/recovery | Btrfs rollback/delete, partition or filesystem changes, disk expansion, device writes | Prohibited in routine integration validation; separate explicit operation plan and confirmation required |
| Fleet/OTA | sign, publish, stage, or apply system updates | Disabled; requires signed metadata/artifacts, key custody, authorization, staged rollout, anti-rollback and recovery design |

Root privilege is not a substitute for approval. Never infer consent from a
configuration flag, a successful dry run, the presence of credentials, or
the fact that a dependency is installed.

## Mandatory safeguards

- **No implicit network writes.** Git pushes, LFS uploads, IPFS publication,
  pinning, remote registry writes, release publication, and OTA are opt-in
  operations with a visible target and confirmation.
- **No implicit host mutation.** Package installation, service changes,
  FUSE mounts, loop mounts, bootloader changes, and root filesystem changes
  must not run during discovery or ordinary unit tests.
- **No implicit rollback or device targeting.** Recovery and storage code must
  validate canonical device/subvolume identities, reject ambiguous targets,
  produce a plan, and require a second confirmation immediately before writes.
- **No shell interpolation of untrusted values.** Prefer argument-vector
  process APIs. Validate paths, URLs, refs, branch names, mountpoints, and
  identifiers; quote handling alone is not sufficient.
- **Check every subprocess result.** A successful adapter result must not be
  reported when a required command failed. Optional failures must be explicit
  in structured output.
- **Credentials stay out of manifests and logs.** Use narrowly scoped,
  short-lived credentials from the approved secret store; redact command output
  and never persist tokens in project configuration.
- **Pin and verify inputs.** Record exact source commit, tool versions, image
  digest, package repository snapshot, and artifact hashes where applicable.
- **Least privilege by default.** Do not request `allow_other`, root, write
  access, or broad runtime permissions unless the reviewed use case requires it.
- **License and provenance are per-project.** The integration catalogue's MIT
  license does not relicense companion repositories, their assets, or their
  dependencies. Preserve notices and verify redistribution rights independently.

## Current source-review examples

These are findings from source inspection, not claims of completed remediation:

- The LFS tracker currently initializes Git/LFS, stages and commits an ISO,
  and can push when `auto_push` is configured. It builds shell command strings
  from paths and configuration values. Keep publication disabled until command
  execution is made argument-safe and target selection is validated.
- The Brig publisher stages and commits data, may push to a configured remote,
  and may pin to an external service. Its command results are not consistently
  checked. Treat publish/pin as network-write operations.
- The wardrobe mount adapter installs with pip, mounts FUSE, requests
  `allow_other`, and describes automatic commit/push behavior. It must not be
  invoked as a read-only browsing feature; separate read-only browsing from
  writable mount and publication.
- The Btrfs adapter creates snapshots and exposes deletion/rollback behavior.
  Rollback currently prints manual root-subvolume replacement instructions;
  it is not a safe automated rollback implementation.
- The System Transparency adapter mounts an ISO and handles signing keys.
  Key generation, signing, and privileged mount operations require an isolated
  builder and explicit key custody; never generate production keys implicitly.
- The checked-in gitStream example contains auto-merge rules. Do not install
  those rules into a live repository without separate policy approval and
  branch-protection validation.

## Required evidence before production activation

For each integration, attach:

1. canonical source URL, immutable commit/tag, license and notices;
2. supported OS, architecture, runtime, and dependency versions;
3. documented inputs/outputs and schema-validated configuration;
4. permissions, network destinations, data sensitivity, and side effects;
5. unit tests plus integration tests using disposable fixtures;
6. negative tests for malformed input, failed subprocesses, timeouts,
   unavailable services, and partial completion;
7. cleanup/recovery evidence and artifact integrity checks;
8. explicit activation approval and rollback/disable procedure.

A passing CI workflow for this repository validates only the checks it runs.
It does not verify external systems, privileged behavior, production readiness,
or the companion projects themselves.
