# Legacy `all-features` Preservation and Extraction Strategy

## Decision

Preserve the complete legacy `all-features` branch as an independently versioned Penguins-eggs generation. **Do not copy or merge the entire application branch into this integrations repository.**

Use this repository for reusable integration packages, adapter contracts, compatibility metadata, and the Generational Migration Engine (GME). Keep the legacy application, commands, core lifecycle, distribution-specific implementation, tests, packaging and release history in the legacy product repository. Extract only capabilities that are genuinely reusable integration modules, and do so through explicit, reviewable, history-aware migrations.

This preserves the user's intent that the complete All-features capability set remain available across both generations without conflating the legacy and newer product architectures.

## Verified source snapshot

Repository: [Interested-Deving-1896/penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs)

| Ref | Purpose | Commit |
|---|---|---|
| `all-features` | Active legacy downstream development line and current default branch | `6dec057e70b5069e60e3d8330824e9040a773a75` |
| `preservation/all-features-pre-upstream-2026-11-23` | Immutable pre-reconciliation preservation ref | `12f271aafb310522f5c7282993f5535739039e62` |
| `master` | Legacy branch in this fork; do not mistake it for upstream `main` | `eb69f2dcc9041658354905d4815a5ddac4a36d6d` |

A GitHub recursive-tree comparison performed for this strategy found:

- `all-features`: 1,217 tracked files.
- `master`: 732 tracked files.
- 716 paths shared.
- 501 paths present only on `all-features`.
- 16 paths present only on `master`.

These are path-overlap counts, not a semantic feature count or proof that shared files are equivalent. They are a useful baseline for the detailed feature and provenance audit. A complete machine-readable Git tree snapshot (all 1,526 tree entries, including 1,217 blobs, with paths, modes, object SHAs and sizes) is preserved in [migration/all-features-source-tree.json](../migration/all-features-source-tree.json), generated from the exact `all-features` commit above; GitHub reported the recursive tree as not truncated. The current `all-features` head is newer than the November 23 preservation ref; preserve and track both refs without rewriting either.

## Why the complete branch should not be copied here

The legacy branch is a full TypeScript/Node.js/oclif application with its own core commands, lifecycle, distribution support, build and release tooling, tests, submodule graph and local integration package. The integrations repository is a separately versioned TypeScript package with a different responsibility: reusable adapters and plugin contracts.

Copying all 1,217 files into this package would:

1. Duplicate the product core and make ownership ambiguous.
2. Mix legacy-generation application code with the reusable plugin package.
3. Create circular or competing dependency paths: the legacy root package declares `penguins-eggs-integrations` as `file:./integrations`, while `.gitmodules` also declares `integrations/penguins-eggs-integrations` as a submodule.
4. Risk importing core-only implementation details as if they were stable plugin APIs.
5. Make release, testing, dependency and security boundaries harder to reason about.
6. Lose the distinction between a preserved source feature and a successfully ported feature.

The legacy branch's own `integrations/README.md` describes both ecosystem tools and a multi-domain plugin inventory. That embedded tree must be reconciled with the standalone package, not copied wholesale on top of it. The canonical ownership and consumption model is tracked by [integrations issue #18](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/issues/18) and [core issue #37](https://github.com/Interested-Deving-1896/penguins-eggs/issues/37).

## Target architecture

| Layer | Authoritative home | What belongs there |
|---|---|---|
| Legacy application generation | `Interested-Deving-1896/penguins-eggs` on `all-features` | Legacy CLI/core, lifecycle, distro support, application-specific tests, docs and packaging |
| New application generation | New-generation Penguins-eggs repository | C/Go implementation and its own native core contracts |
| Reusable integration package | This repository | Generic adapters, plugin contracts, schemas, compatibility metadata, mock-host tests and GME planner |
| Independent companion projects | Their own repositories | Tools/services/data sources with their own history, releases and CI |
| Repository/workflow orchestration | FSA | Cross-repository PRs, CI evidence, mirroring and controlled automation |

The host application owns lifecycle semantics and authorization. Integrations must not become a second product core or a repository-automation engine.

## Extraction and migration workflow

### 1. Preserve and establish provenance

- Keep `all-features` and `preservation/all-features-pre-upstream-2026-11-23` intact.
- Record source commit, source path, original project/submodule identity, license/provenance, dependencies and relevant tests for each candidate capability.
- Do not force-push, reset, delete or repoint existing refs.
- Do not write to `pieroproietti` upstream repositories.

### 2. Build a complete feature inventory

Audit the whole branch, not only its existing `integrations/` directory. Classify every top-level component and capability as one of:

- **Legacy core:** remains in the legacy product.
- **Reusable adapter/plugin:** candidate for extraction into this repository after contract and dependency review.
- **Independent companion:** remains in its own repository and is referenced by a pinned descriptor.
- **New-generation port:** requires an implementation adapted to the newer C/Go architecture.
- **Shared specification/data:** may be represented by a language-neutral schema or contract.
- **Legacy-only/unsupported:** retained in the legacy generation, with an explicit reason if not portable.

For each feature record: stable ID, source path(s), source commit, current behavior, lifecycle hooks, dependencies, external commands, privilege requirements, distro/architecture support, license, tests, security/privacy implications, destination, compatibility classification, port owner/status, and evidence.

### 3. Extract reusable integrations selectively

For a capability approved as a reusable integration:

- Define a versioned host contract and typed adapter boundary.
- Prefer documented CLI/protocol interfaces over importing private core modules.
- Keep optional dependencies optional and disabled unless explicitly enabled.
- Provide a mock host, fixtures, unit/contract tests and clean-checkout build coverage.
- Preserve provenance and attribution. Use history-preserving extraction where practical; otherwise record source path and source commit in the adapter manifest.
- Do not bundle or execute companion repositories merely because a descriptor references them.

### 4. Port product features by generation

The GME planner in [PR #22](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/pull/22) is the appropriate reusable planning foundation. It is read-only and does not apply transformations. Complete GME with generation-specific descriptors, mapping rules, fixtures, dry-run diffs, conflict/provenance reports, rollback guidance and host-controlled application.

A legacy TypeScript feature is not automatically portable to the C/Go generation. Classify it as portable, adaptation-required, conditional, manual or unsupported; implement and test each destination separately. Keep the original legacy feature intact while a new-generation counterpart is developed.

### 5. Reconcile duplicate integration sources

Before changing package wiring, inventory the legacy `integrations/` tree, the local `file:./integrations` package dependency, the Git submodule, and the standalone package. Establish exactly one canonical source for reusable runtime plugins and one pinned consumption model. Do not delete or replace either copy until the path-by-path ownership and API comparison is complete.

### 6. Validate and release safely

- Build and test the legacy generation and new generation independently.
- Run integration contract tests against mock hosts.
- Validate manifests/schemas, package lockfiles, submodule pins, licenses and dependency security.
- Test supported distributions and architectures where applicable.
- Keep ISO creation, privileged hardware jobs, signing, publishing, deployment and mirror propagation outside ordinary migration validation unless separately approved.
- Publish a reviewable migration report and PRs grouped by capability/domain. Do not claim a feature is ported until its destination tests and end-to-end evidence pass.

## Existing coordination work

- [This repository #18 — governed integration architecture](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/issues/18)
- [This repository #21 — register generation repositories](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/pull/21)
- [This repository #22 — GME planning engine](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/pull/22)
- [Core repository #27 — GME cross-generation migration](https://github.com/Interested-Deving-1896/penguins-eggs/issues/27)
- [Core repository #31 — reconcile all-features with upstream while preserving downstream work](https://github.com/Interested-Deving-1896/penguins-eggs/issues/31)
- [Core repository #37 — reconcile standalone and embedded integration source of truth](https://github.com/Interested-Deving-1896/penguins-eggs/issues/37)

## Completion criteria

The work is complete only when:

1. Every tracked legacy capability has an inventory disposition and source provenance.
2. The full legacy branch and preservation ref remain intact.
3. Every selected integration extraction has a versioned contract, tests and reproducible source pin.
4. Every selected new-generation port is adapted to the new host architecture and passes its own tests.
5. Standalone and embedded integration sources have one documented source of truth and pinned consumption.
6. Compatibility, unsupported features, unresolved conflicts and security/privilege requirements are explicit.
7. Both generations build and pass their applicable test matrices.
8. No legacy capability is marked complete merely because it has been catalogued or planned.

**Current status:** strategy and source baseline documented; full feature-by-feature inventory, extraction, cross-generation ports and end-to-end tests remain outstanding.
