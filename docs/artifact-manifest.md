# Verified Penguins-Eggs artifact manifest

The `penguins-eggs-integrations/artifacts` subpath provides
`buildPenguinsEggsArtifactManifest`, a read-only helper for converting
**host-supplied artifact paths** into a normalized manifest with byte size and
SHA-256 evidence.

## Contract

The caller must supply:

- a stable, non-empty `runId` from the host or GUI request lifecycle;
- one or more existing absolute `allowedRoots` that the host trusts;
- explicit artifact paths and kinds observed after the command completes;
- a positive `maxArtifactBytes` limit.

The helper resolves each path, requires the resolved target to remain within an
allowed root, requires a regular file, enforces the byte limit, calculates
SHA-256, and rejects duplicate canonical paths. In-root symlink aliases are
reported as both `sourcePath` and canonical `path`; symlinks resolving outside
the allowed roots are rejected. Results are sorted by canonical path.

## Usage

```ts
import { buildPenguinsEggsArtifactManifest } from 'penguins-eggs-integrations/artifacts'

const manifest = await buildPenguinsEggsArtifactManifest({
  runId: hostRunId,
  allowedRoots: [snapshotDirectory, auditDirectory],
  artifacts: [
    { kind: 'iso', path: isoPath },
    { kind: 'sbom', path: sbomPath },
  ],
  maxArtifactBytes: 50 * 1024 * 1024 * 1024,
})
```

The host must discover and classify the files; this helper does not infer output
names from CLI flags, execute `eggs produce`, generate a run ID, or claim that
an empty manifest means a successful run. The caller is responsible for
representing command status and partial/failing runs in its surrounding result.

## Safety and limitations

- Read-only: no files are created, copied, renamed, deleted, or modified.
- No shell commands, process execution, workflow dispatch, signing, publication,
  or network access.
- No BDFS workspace is created or mounted. BDFS staging remains a separate,
  not-yet-implemented host operation with independent authorization.
- All paths and roots must be explicit and absolute; no default output paths are
  assumed.
- Symlink targets must resolve inside an explicit allowed root.
- Each file is checked before and after hashing; a detected change aborts the
  manifest operation.
- The helper is not a substitute for a host-owned run-correlation protocol or
  for an artifact manifest emitted directly by Penguins-Eggs.

The result shape is defined by
[the JSON Schema](../schemas/penguins-eggs-artifact-manifest.schema.json).
