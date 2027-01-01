# Secondary Penguins-eggs Candidate Source Review

Review date: 2026-12-04

This is a read-only, source-level review of selected repositories discovered in the profile inventory. It supplements, but does not replace, full code, dependency, license, provenance, and commit-pin audits. No candidate code was executed and no candidate repository was modified.

## Findings and disposition

### `penguins-eggs-audit` — separate operator automation, not a runtime plugin

Inspected:
- `.github/workflows/pr-automation.yml`
- `.github/workflows/token-health.yml`
- `README.md`

The project is a broad repository/supply-chain automation system. Its PR workflow grants `pull-requests: write` and `issues: write`, reads repository variables controlling reviewer assignment, labels, risk flags and auto-merge path patterns, and can invoke a GraphQL auto-merge operation when `SYNC_TOKEN` is configured. The default auto-merge patterns include documentation and selected maintenance paths. The token-health workflow reads GitHub and GitLab credentials from Actions secrets and can create, comment on, or close alert issues.

Disposition:
- Keep as an independently operated FSA/audit companion.
- Do not load it as a Penguins-eggs runtime plugin or grant it runtime credentials.
- Require least-privilege permissions, protected environments for write-capable actions, explicit auto-merge policy, token scope/expiry review, secret redaction, and dry-run tests before any orchestration connection.
- Treat workflow dispatch and issue/PR writes as separate operator-authorized actions.

### `eggs-of-deno` and `denos-eggs` — distinct generations/experiments

Inspected both README files and `eggs-of-deno/deno.json`.

The README for `eggs-of-deno` describes a substantial experimental remastering/backup/PXE tool with privileged ISO and system operations, multi-distribution and multi-architecture ambitions, and release/install paths. Its Deno tasks use `--allow-all` for both run and compile. This is a broad capability grant and must not be copied into a future adapter or sandbox as-is.

The README for `denos-eggs` describes an earlier work-in-progress CLI mock-up using Cliffy and autocomplete. The two repositories should not be collapsed or treated as equivalent based on their names.

Disposition:
- Preserve both repositories and their histories.
- Model `eggs-of-deno` as a separate experimental generation/product until feature, API, security and release parity are demonstrated.
- Keep `denos-eggs` as a historical/early prototype unless a later source audit proves independently reusable code.
- Any future adapter must use narrowly scoped Deno permissions and fixture-based contract tests; never inherit `--allow-all` by default.

### `eggs-gui` — separate UI project; package identity needs reconciliation

Inspected `README.md` and `package.json`.

The README describes a multi-frontend UI: Go daemon, BubbleTea TUI, NodeGUI desktop app and NiceGUI web frontend. However, the inspected package manifest identifies the package as `@openos-project/eggs-ai`, describes an AI agent, exports AI SDK/engine/provider/bridge entry points, and points its repository/homepage/bugs metadata to a GitLab `eggs-ai` project.

This is a material identity mismatch between the repository name/README and package metadata. It is not safe to infer that the package manifest belongs to the GUI application.

Disposition:
- Keep `eggs-gui` separate as a potential UI client.
- Reconcile package identity, source tree, build entry points and GitLab linkage before cataloguing executable package interfaces.
- Do not rename packages, publish, or rewrite metadata as part of this integration catalogue change.
- Treat the README architecture as descriptive evidence, not proof that all four components currently build or interoperate.

### `penguins-eggs-book` — documentation companion, not runtime integration

Inspected `README.md` and `SUMMARY.md`.

The summary contains product documentation chapters covering the core application, Wardrobe, eggs-ai, eggs-gui, Android image production, the integrations ecosystem, distribution/security, RISC-V and ChromiumOS. The README also describes repository mirroring and content automation.

Disposition:
- Keep as a documentation/book companion.
- Link to it from the suite/control-plane documentation and integration catalogue as a documentation source.
- Do not package book content as runtime code or let documentation mirroring workflows become implicit product dependencies.
- Verify content licensing and media provenance before any content redistribution or generated book publishing.

### `penguins-over-the-air` — OTA concept remains unimplemented in reviewed docs

Inspected `README.md` and `LICENSE`.

The README still marks project description, architecture, usage and CI documentation as pending. The repository includes GPL-3.0 license text, but that alone does not establish an OTA protocol or implementation contract.

Disposition:
- Keep as a separate, deferred OTA project.
- Do not add an executable OTA adapter or enable update delivery.
- Before implementation, define signed metadata and artifacts, trusted key lifecycle, rollback/anti-rollback behavior, staged rollout, authorization, recovery, audit logging, and failure-safe update semantics.
- Confirm the license applies to the actual source files and review third-party assets/dependencies separately.

## Cross-project integration rule

These projects remain independently versioned and maintained. The integrations repository may catalogue them and later define narrow, versioned contracts, but catalogue registration does not install, activate, execute, publish, or confer credentials on any project.

## Validation limits

- Reviewed the named README, manifest, workflow and table-of-contents files listed above.
- Did not execute scripts, workflows, builds, package installation, release, deployment, or networked update operations.
- Did not inspect secret values or attempt to access private credential stores.
- Did not perform complete recursive source, dependency, license, SBOM, provenance, or commit-pin audits.
- No writes were made to upstream `pieroproietti` repositories.
