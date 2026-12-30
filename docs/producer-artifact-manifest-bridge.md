# Producer result to verified artifact manifest bridge

`buildProducerArtifactManifest` converts only artifact paths explicitly reported by a versioned producer terminal result into the existing verified manifest. It performs host-side read-only verification; it does not execute a producer or stage files.

## Acceptance rules

- The result must pass the versioned structural guard.
- Failed and cancelled runs cannot create an artifact handoff.
- A succeeded run must report process exit code zero. Partial runs may retain explicitly observed outputs; the caller remains responsible for deciding whether those outputs are appropriate for the next stage.
- Every artifact producer identity must match the terminal result producer.
- Artifacts marked `failed-verification` are rejected.
- Only producer-reported paths and kinds are considered. There are no directory scans, filename guesses, CLI-flag inference, or newest-file selection.
- The existing manifest builder independently enforces host-owned allowed roots, regular files, symlink containment, size ceilings, stable reads, and SHA-256.
- Producer-reported size and digest values are compared with host observations. Missing values are acceptable for pending verification; the host manifest still contains its own observed size and SHA-256.

## Limits

No run ID is generated, no producer is launched, no unreported artifacts are discovered, and no files are copied. This bridge does not write manifests to disk, invoke BDFS, create workspaces, mount filesystems, demote workspaces, sign, publish, or deploy. An empty artifact list is not proof that a run produced a usable image.
