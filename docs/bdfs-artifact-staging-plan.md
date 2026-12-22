# BDFS artifact staging plan

The `penguins-eggs-integrations/artifacts` subpath now exposes
`buildBdfsArtifactStagingPlan`. It converts a verified Penguins-Eggs artifact
manifest into a deterministic, non-executing plan for a host-owned staging
directory and a BDFS overlay workspace.

## Why overlay

BDFS source inspection shows:
- `overlay` accepts a directory on any filesystem and mounts it as a read-only
  lower layer with a writable upper layer;
- `btrfs` requires the source directory to reside on BTRFS;
- `dwarfs` expects a DwarFS image, not a generic ISO, SBOM, or collection of
  files.

The planner therefore selects only `overlay`. It does not guess that an ISO
is a DwarFS image or use the BTRFS backend on an unverified filesystem.

## Plan contents

The plan contains:
1. creation of a unique run-specific staging directory beneath an explicit
   absolute host-owned root;
2. copy-and-verify steps for each manifest artifact, retaining the expected
   size and SHA-256 digest;
3. a BDFS argument vector for
   `bdfs dev create --name NAME --source STAGING_DIRECTORY --backend overlay`.

Artifact destination names are generated from a stable ordinal and digest
prefix. The opaque host run ID is hashed before being used in the staging path.
The workspace name follows the same 1–64 character single-component rule
implemented in BDFS PR #297.

## Strict non-execution boundary

The planner is pure: it does not inspect or mutate the filesystem, copy files,
run shell commands, invoke BDFS, create workspaces, mount filesystems, demote
workspaces, create DwarFS images, run OSTree operations, or clean up directories.

The returned plan explicitly marks that execution requires operator approval
and privileged operations. A future executor must canonicalize and protect the
staging root, refuse pre-existing destinations, copy without moving source
artifacts, verify every copy, and obtain separate approval before the BDFS
create command (which performs bind and overlay mounts).

Until BDFS PR #297 is independently reviewed and merged, the host must retain
its own strict workspace-name validation. This plan does not imply that PR #297
has merged.

No automatic cleanup step is included: workspace drop/unmount and staging
directory deletion are separate potentially destructive actions.

## Usage

```ts
import {
  buildBdfsArtifactStagingPlan,
  buildPenguinsEggsArtifactManifest,
} from 'penguins-eggs-integrations/artifacts'

const manifest = await buildPenguinsEggsArtifactManifest({
  runId: hostRunId,
  allowedRoots: [snapshotDirectory, auditDirectory],
  artifacts: observedArtifacts,
  maxArtifactBytes: 50 * 1024 * 1024 * 1024,
})

const plan = buildBdfsArtifactStagingPlan({
  manifest,
  stagingRoot: '/srv/penguins-eggs/staging',
  workspaceName: 'eggs-run-0001',
})

// The host displays/reviews this plan. It does not execute it automatically.
```
