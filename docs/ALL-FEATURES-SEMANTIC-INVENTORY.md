# All-features semantic inventory — first evidence-backed pass

## Scope and source pin

This inventory is derived from the complete Git tree of [`Interested-Deving-1896/penguins-eggs`](https://github.com/Interested-Deving-1896/penguins-eggs/tree/all-features), pinned to commit [`6dec057e70b5069e60e3d8330824e9040a773a75`](https://github.com/Interested-Deving-1896/penguins-eggs/commit/6dec057e70b5069e60e3d8330824e9040a773a75). It preserves the source-tree manifest in [`migration/all-features-source-tree.json`](all-features-source-tree.json).

- **1217 tracked blob files** are represented in the machine-readable inventory.
- **1526 total tree entries** were present in the source snapshot.
- This is a path-and-document evidence baseline, not a claim that every file or feature has been behaviorally audited.
- No legacy application source is copied into this repository by this change.

## Architectural disposition

| Area | Default owner / destination | Treatment |
|---|---|---|
| **Legacy product core** | penguins-eggs legacy generation | Keep product behavior and legacy CLI/lifecycle ownership in the legacy application; extract only stable host-neutral contracts or adapters. |
| **Distribution and package backends** | legacy core; selected shared specifications; new-generation port after capability mapping | Backend implementations are host- and distro-specific; port semantics and tests, not TypeScript files. |
| **Image and live-system production pipeline** | legacy core; selected reusable build adapters; new-generation port | Privileged filesystem, bootloader, encryption, image-writing and signing behavior requires explicit safety review and integration tests. |
| **Installer, Calamares, branding and customization** | legacy core; companion integration where separately maintained; new-generation port | Installer modules and distro settings are not generic plugins until their host contract is defined. |
| **CLI commands and operational tools** | legacy core; selected CLI adapters or companion projects | Command UX belongs to each product generation; share command contracts and behavior specifications where useful. |
| **Integration plugin catalog** | penguins-eggs-integrations after per-plugin review | Existing embedded integration tree is a candidate source, not an automatic import; reconcile with standalone repo and submodule before extraction. |
| **Companion ecosystem projects** | independent companion repositories; integrations catalog/manifest | Preserve repository histories and licenses; integrations should reference or package them only under explicit ownership contracts. |
| **Build, packaging, release and CI automation** | generation-specific CI; reusable workflow/action repositories when independently reusable | Do not import secrets or activate publishing, mirroring, privileged deployment, or auto-merge behavior as part of inventory. |
| **Documentation, tests and fixtures** | source-of-truth docs/tests in owning project; shared conformance suites where portable | Preserve provenance; tests are evidence only after they are run against the intended target. |

## First-pass capability map

1. **Legacy product core:** CLI command surface, configuration, runtime utilities, distro detection, package manager abstraction, system services, user/network/device helpers and application lifecycle.
2. **Distribution backends:** distro-specific package and system operations, derivatives/flavours and installer compatibility. Existing backend implementations remain legacy-generation code until separately ported.
3. **Image production:** live filesystem preparation, squashfs/compression, initrd/dracut, kernel and bootloader handling, EFI/ISO/disk image generation, LUKS-related flows, Android/ChromeOS-related image paths and production orchestration. These paths include privileged and destructive operations and are not safe to activate through a generic plugin loader without review.
4. **Installer/customization:** Calamares configuration, distro-specific installer modules, branding, keyboard/locale/network and system customization.
5. **CLI and operations:** produce, adapt, setup/install/purge, status, update, export, AI, GUI, IPFS/LFS, wardrobe, tools and related command families. Command implementations are generation-specific; command contracts can be documented and reimplemented.
6. **Integration plugins:** embedded plugin domains include build infrastructure, distribution, developer workflow, decentralized distribution, configuration management and packaging. Treat each plugin as an unverified extraction candidate until source, license, runtime dependencies, host assumptions, tests and security behavior are checked.
7. **Companion ecosystem:** recovery, powerwash, immutable framework, kernel manager, audit, GUI, AI and Incus/distrobuilder-related components appear as companion/subtree or submodule references. Keep independent histories and ownership; use integrations for registry metadata, compatibility contracts and adapters.
8. **Build/release automation:** workflows, package scripts, artifact generation, release, mirror and documentation automation must be assessed independently. This inventory does not activate any publishing, mirroring, deployment or privileged workflow.
9. **Docs/tests/fixtures:** preserve in the owning generation; reusable behavioral tests may be extracted only after stable contracts exist.

## Source-document inconsistencies to resolve

The source documentation is internally inconsistent, so this inventory intentionally does not choose one headline count:

- `integrations/README.md` claims 46 plugins across six domains and describes eight ecosystem tools.
- `integrations/INTEGRATIONS.md` says 49 plugins in its opening paragraph, later says 46, says four ecosystem tools in its opening paragraph, enumerates eight tools in its table, and shows six in its lifecycle hook matrix.
- `integrations/INTEGRATION-SPEC.md` scopes 31 git-based projects across six domains. That is a separate project list, not necessarily a count of implemented plugins or companion repositories.

These counts must be reconciled against the actual source directories, standalone integrations repository, submodule declarations and package wiring before extraction.

## Important integration-source-of-truth conflict

The legacy root `package.json` declares `penguins-eggs-integrations` as `file:./integrations`, while `.gitmodules` declares a nested submodule at `integrations/penguins-eggs-integrations`. The embedded `integrations/` directory also contains its own catalog, plugin sources and companion subtree references. These are distinct mechanisms and must be compared path-by-path with the standalone repository before any move, deletion, submodule replacement or package dependency change.

## Review status and next steps

- [x] Pin source commit and preservation ref.
- [x] Capture every tracked blob path, mode, blob SHA and byte size.
- [x] Establish first-pass architectural ownership buckets.
- [x] Record contradictory source-document counts rather than silently normalizing them.
- [ ] Audit each command and core module for behavior, dependencies, privileges and tests.
- [ ] Audit each embedded plugin against the standalone integrations repository and its declared upstream/license.
- [ ] Audit each companion subtree/submodule and determine canonical repository/history.
- [ ] Produce per-capability decisions: retain, extract, reference, port, defer or retire.
- [ ] Implement selected extractions behind versioned contracts and test suites.
- [ ] Port selected capabilities to the new C/Go generation and verify parity independently.

**Status:** first evidence-backed inventory baseline only. It is not full extraction, feature parity, test certification or approval to execute privileged integrations.


## Initial embedded-versus-standalone comparison sample

A first exact Git blob-SHA comparison was run on six representative plugin implementation files against the standalone `penguins-eggs-integrations` repository's `master` branch:

| Domain | Sample | Result |
|---|---|---|
| Build infrastructure | `st-output/st-output.ts` | Identical blob SHA |
| Configuration management | `wardrobe-read/wardrobe-read.ts` | Identical blob SHA |
| Decentralized | `brig-publish/brig-publisher.ts` | Identical blob SHA |
| Developer workflow | `security-scan/verity-ops-pipeline.ts` | No file at the corresponding standalone path |
| Distribution | `gentoo-installer/gentoo-installer.ts` | No file at the corresponding standalone path |
| Packaging | `release-downloader/eggs-download.sh` | Present but different blob SHA |

This is a **six-file sample only**, not a full diff. It demonstrates that the embedded and standalone trees are not uniformly identical or uniformly separate. A complete path/hash/content comparison is required before selecting a canonical source or moving files.
