# Penguins-Eggs GUI run-correlation and artifact-provenance audit

This is a source-backed comparison of the maintained `eggs-gui` implementation
and the standalone `penguins-gui` prototype. It complements
[runtime artifact discovery](./runtime-artifact-discovery.md). It does not
execute either GUI, invoke Eggs, or claim that an artifact was produced.

## Source baselines

| Project | Repository / ref | Inspected source |
|---|---|---|
| Unified eggs-gui | [Interested-Deving-1896/eggs-gui](https://github.com/Interested-Deving-1896/eggs-gui), commit `9115d7a71be0c0b3ac62c5b80abd3edb10481cfa` | `ARCHITECTURE.md`, `proto/eggs-gui.json`, `daemon/internal/rpc/server.go`, `daemon/internal/eggs/executor.go`, `src/bridge/daemon-client.ts` |
| Standalone penguins-gui | [pieroproietti/penguins-gui](https://github.com/pieroproietti/penguins-gui), commit `795f5b18ee5b6db919c79a249e0f164f253e59d9` | `README.md`, `main.go`, `go.mod` |

## Unified eggs-gui

The architecture describes a Go daemon shared by TUI, NodeGUI, and web
frontends, communicating through JSON-RPC over a Unix socket. The documented
produce method streams output and describes a result with `taskId` and
`exitCode`.

The inspected implementation does not yet fulfill that documented correlation
contract:

- `eggs.produce` dispatches the command and returns only `exitCode`.
- Stream notifications carry `line` and `isStderr`, but no task/run identifier.
- The daemon's response therefore cannot correlate output notifications with a
  stable producer run identifier.
- The inspected produce response contains no artifact array, absolute output
  paths, artifact kinds, byte sizes, SHA-256 values, or producer completion
  observations.
- A process exit code is not an artifact manifest and does not prove that
  optional recovery, SBOM, attestation, or image-export steps created outputs.

The protocol JSON schema/documentation advertises `taskId` alongside
`exitCode`, while the inspected server handler currently emits only
`exitCode`. Treat this as a documentation/implementation mismatch, not as
evidence that a task identifier is available at runtime.

## Standalone penguins-gui

The README describes a separate Fyne desktop application that invokes the
public Eggs CLI, streams textual output, and locates the newest ISO directly in
`/home/eggs`. It explicitly lists artifact management as outside the initial
prototype scope.

That newest-file lookup is useful for a human-facing convenience flow, but it
is not a producer-correlated artifact contract: it does not establish which
run created a file, enumerate optional outputs, or provide per-artifact
integrity/provenance metadata. The inspected entry point starts the UI (apart
from a dedicated GRUB helper path); no structured producer-result bridge is
declared in the README/API surface inspected here.

## Contract comparison

| Capability | Unified eggs-gui | Standalone penguins-gui |
|---|---|---|
| GUI/CLI invocation | Daemon JSON-RPC method | Public Eggs CLI |
| Output streaming | Yes, notifications | Text log |
| Stable run correlation | Not established by inspected handler | Not established |
| Result exit status | Yes | Process outcome displayed; no artifact result contract documented |
| Artifact path discovery | No producer artifact list | Newest ISO convenience lookup only |
| Artifact kinds / optional outputs | Not returned | Not returned |
| Per-artifact size and SHA-256 | Not returned | Not returned |
| Artifact-management scope | Not established by inspected produce contract | Explicitly outside prototype scope |

## Required integration contract

Before either GUI can be treated as an automatic artifact producer, the
producer/daemon boundary should return one terminal structured result containing:

1. A host-correlated request ID and immutable run ID.
2. Process exit code and terminal status, distinct from post-processing status.
3. Every artifact actually observed, each with kind, absolute path, producer,
   completion status, byte size, and SHA-256 (or a clear pending-verification
   state).
4. Explicit skipped/failed optional steps and warnings.
5. Stream notifications carrying the same run ID, so interleaved operations
   cannot be conflated.
6. A schema/version contract and tests proving that documented fields match
   actual daemon responses.

The host, not the GUI or producer, must enforce allowed roots, size limits,
symlink policy, and BDFS workspace policy. Only verified observed paths may be
passed to `buildPenguinsEggsArtifactManifest`. Do not infer outputs from
enabled flags, a successful exit code alone, or a "newest ISO" scan.

## Status

- Source audit: completed for the pinned/current files listed above.
- eggs-gui task/run correlation: incomplete; protocol documentation and handler
  disagree about `taskId`.
- eggs-gui artifact manifest: unavailable.
- penguins-gui run correlation and artifact manifest: unavailable.
- Automatic GUI-to-BDFS staging: blocked; no execution is implemented here.
- Product repositories: read-only inspection only; no upstream changes.
