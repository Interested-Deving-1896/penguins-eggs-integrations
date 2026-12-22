# Penguins-Eggs runtime artifact discovery contract

This document records what a host can safely discover from the current
`all-features` implementation and what still requires a producer-side
structured result. It complements
[the verified manifest builder](./artifact-manifest.md): that API hashes
explicit paths but deliberately does not guess which outputs a command created.

## Source baseline

The inventory is pinned to
[`OpenOS-Project-Ecosystem-OOC/penguins-eggs` commit
`6c49bb6970e4c460be68e086d3618f6f9ec4499c`](https://github.com/OpenOS-Project-Ecosystem-OOC/penguins-eggs/commit/6c49bb6970e4c460be68e086d3618f6f9ec4499c).
The source currently exposes no single machine-readable produce result containing
run identity, final status, and all artifact paths. The inventory fixture is
therefore an implementation contract and source map, not a claim that runtime
discovery is already implemented.

## Artifact observations

| Kind | Source-backed output rule | Discovery confidence |
|---|---|---|
| ISO | `makeIso` links `snapshot_mnt + isoFilename` into `snapshot_dir + isoFilename`. Resolve the alias and retain both supplied and canonical paths. | Confirmed |
| ISO checksums | When `make_md5sum` is enabled, MD5 and SHA-256 sidecars are written beside the ISO alias. | Conditional |
| Recovery ISO | Recovery adapter targets `isoPath.replace('.iso', '-recovery.iso')`; include only after successful adapter completion and an actual regular file check. | Conditional |
| SBOM | Syft writes `<outputDir>/<ISO basename>.sbom.<json|txt>`. Standalone `--sbom` defaults to `snapshot_dir/sbom`; `--audit` defaults to `/var/lib/eggs/audit`, except combined `--audit --sbom` uses `snapshot_dir/sbom`. | Confirmed path rule; conditional output |
| Attestation | Vouch writes `<outputDir>/<ISO basename>.attestation.json` when a key is configured and attestation succeeds. `--audit-output` or the audit default determines the directory. | Confirmed path rule; conditional output |
| Incus/LXC image artifacts | Distrobuilder writes into the configured output directory, default `/var/lib/eggs/distrobuilder`. The producer's publication method documents `incus.tar.xz`, `rootfs.tar.xz`, and optional `disk.qcow2`. | Documented expected names; must verify existence |
| License policy | Grant may create `.grant.yaml` in the audit output directory when no policy path is supplied. This is audit configuration, not a distributable build artifact by default. | Conditional; exclude from default artifact manifest |

The exact output rules are preserved in
[`src/commands/produce.ts`](https://github.com/OpenOS-Project-Ecosystem-OOC/penguins-eggs/blob/6c49bb6970e4c460be68e086d3618f6f9ec4499c/src/commands/produce.ts),
[`src/classes/ovary.d/make-iso.ts`](https://github.com/OpenOS-Project-Ecosystem-OOC/penguins-eggs/blob/6c49bb6970e4c460be68e086d3618f6f9ec4499c/src/classes/ovary.d/make-iso.ts),
[`syft-generate.ts`](https://github.com/Interested-Deving-1896/penguins-eggs-audit/blob/main/plugins/sbom/syft-generate/syft-generate.ts),
[`vouch-attest.ts`](https://github.com/Interested-Deving-1896/penguins-eggs-audit/blob/main/plugins/security-audit/vouch-attest/vouch-attest.ts),
and
[`distrobuilder-hook.sh`](https://github.com/Interested-Deving-1896/penguins-distrobuilder/blob/main/integration/eggs-plugin/distrobuilder-hook.sh).

## Required host protocol

A future producer/GUI integration should return one structured result after the
produce lifecycle finishes:

- host-correlated `runId` and request ID;
- terminal command status and exit code, distinct from optional post-processing
  status;
- every artifact actually observed, with kind, absolute path, producer, and
  completion status;
- warnings and skipped optional steps;
- allowed roots and byte limits remain host policy, never producer authority.

The host must then pass only observed paths to
`buildPenguinsEggsArtifactManifest`. It must not infer that a flag implies a
file exists. Missing tools, failed recovery, skipped Syft/Vouch, and failed
distrobuilder operations must be represented as skipped/failed observations,
not fabricated artifacts. Empty artifact lists are valid for failed or
incomplete runs and never establish success.

## Side-effect classification

The collector must not run `eggs produce` or any post-produce hook. In
particular, it must treat these options as effectful and disabled unless a
separate host policy authorizes them:

- `--lfs`: tracks the ISO in Git LFS;
- `--ipfs`: publishes the ISO through Brig/IPFS;
- `--publish-incus`: uploads distrobuilder outputs to a remote platform;
- `--snapshot`: creates BTRFS snapshots;
- `--audit-hardening`: modifies the snapshot chroot;
- `--recovery`: invokes a recovery adapter and may download its code if absent;
- `--distrobuilder`: runs an external image builder and writes an output tree;
- configured post-produce plugins: arbitrary plugin code may have effects.

The artifact collector itself is read-only. It may inspect explicit trusted roots,
but it must not mount ISOs, invoke Syft/Vouch/distrobuilder, follow untrusted
symlinks outside allowed roots, copy files, or stage into BDFS.

## BDFS handoff

After discovery and SHA-256 manifest construction, a separate BDFS adapter may
prepare a dry-run staging plan. Actual workspace creation, mounts, demotion,
archive generation, or deletion remain separate operations and require their
own confirmation. Until the workspace-name hardening in BDFS PR #297 is
independently reviewed and merged, the host must continue to enforce a strict
single-component workspace name.

## Status

- Source inventory: implemented in this PR.
- Runtime structured result emitted by Penguins-Eggs: not yet implemented.
- GUI request/result correlation: incomplete.
- Manifest hashing from explicit observations: implemented in integrations PR #60.
- BDFS staging execution: not implemented and not authorized here.
