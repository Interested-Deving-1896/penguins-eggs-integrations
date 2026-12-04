# Profile Candidate Source Review

**Review date:** 2026-12-03  
**Discovery parent:** [PR #27](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/pull/27)  
**Scope:** The 16 new review candidates identified by the owner-profile search.

## Review method and limits

This is a first-pass, read-only source review. It used each candidate's default-branch README, repository metadata, and selected Git tree/workflow/script entries where available. It did not clone or execute any repository, install dependencies, run builds, inspect every source file, validate every license file, or verify release artifacts. Consequently, this report records disposition and next review requirements, not a security certification or approval to execute.

Default branches are discovery references, not immutable dependency pins. A future executable contract must record a verified commit SHA, license evidence, supported interface, compatibility range, tests, and an explicit operator/privilege model.

## Executive disposition

| Candidate | Evidence-backed role | Disposition | Why |
|---|---|---|---|
| [Penguins-Eggs-Suite](https://github.com/Interested-Deving-1896/Penguins-Eggs-Suite) | Suite/control-plane shell | **Keep separate; architecture discovery** | Its README is only a title and “Penguins-eggs Control Plane”; the default branch tree contains only that README. Too little implementation evidence to define a monorepo boundary or integration API. |
| [basket](https://github.com/Interested-Deving-1896/basket) | Public artifact browser/download site | **Separate web service; security review** | README says it adapts tinyFileManager, with download counting and README rendering still on its TODO list. Review inherited code/license, upload/write exposure, path traversal, download redirects, and analytics before deployment. |
| [eggs-ai](https://github.com/Interested-Deving-1896/eggs-ai) | Identity mismatch; README describes immutable-linux-framework | **Do not register as eggs AI yet** | README title, clone URL, architecture and mirror chain identify immutable-linux-framework; it describes Go immutable-Linux tools plus a Node AI agent. Resolve repository identity/ownership and intended canonical project first. |
| [eggs-of-deno](https://github.com/Interested-Deving-1896/eggs-of-deno) | Experimental Deno remastering generation | **Keep as separate product-generation experiment** | README explicitly calls it an experiment/rewrite and describes remastering, backup, PXE, packaging and system mutation. Do not vendor into integrations; compare behavior and lineage against legacy/current generations separately. |
| [penguins-pivot](https://github.com/Interested-Deving-1896/penguins-pivot) | Distro-conversion tool with documented eggs integration entry point | **High-priority adapter candidate; source review required** | README documents integration.sh, environment-variable inputs, and a flow that invokes eggs produce. Verify the actual script path/content, distro conversion operations, cleanup, privilege boundaries, and whether the contract can be made declarative/dry-run capable. |
| [penguins-eggs-audit](https://github.com/Interested-Deving-1896/penguins-eggs-audit) | Broad repository/supply-chain automation toolkit | **Separate operator tool; high-risk workflow review** | README describes 39 git-based projects, SBOM/security/mirroring and many automation workflows. Inspected pr-automation.yml: it grants PR/issue write permissions and has configurable auto-merge patterns. Inspected token-health.yml: reads GitHub/GitLab token secrets and opens/closes alert issues. Do not connect or enable workflows as a runtime plugin; audit every script, permission, trigger and secret use first. |
| [penguins-eggs-prefix](https://github.com/Interested-Deving-1896/penguins-eggs-prefix) | Unknown | **Deferred; purpose clarification required** | README is a generated template with description, architecture, usage and CI all pending. No contract can be inferred from the name. |
| [penguins-eggs-repo](https://github.com/Interested-Deving-1896/penguins-eggs-repo) | Native package repository/archive | **Distribution infrastructure; signing review** | README lists distro-specific native repositories. The tree contains package archives, repository metadata and public-key material. Treat as a package-distribution origin, not a plugin. Verify repository metadata, signing-key custody/rotation, package provenance, retention and publishing process before trusting it as an installation source. |
| [penguins-eggs-ppa](https://github.com/Interested-Deving-1896/penguins-eggs-ppa) | PPA/package archive candidate | **Deferred; identity and license review** | README is still a generated placeholder with no project description, architecture, CI details or detected license. Establish whether it is distinct from or a subset of penguins-eggs-repo; do not assume a publishing contract. |
| [denos-eggs](https://github.com/Interested-Deving-1896/denos-eggs) | Early Deno CLI mock-up | **Archive as distinct experiment; no integration** | README says work in progress and describes a Cliffy-based mock-up/autocomplete prototype. It is not equivalent in scope or maturity to eggs-of-deno. |
| [penguins-eggs-stage3](https://github.com/Interested-Deving-1896/penguins-eggs-stage3) | Stage-3 root filesystem builder plus eggs image production | **Build-pipeline candidate; privileged execution review** | README and build-naked.sh show root-required distro/release/architecture builds, stage3 construction, eggs installation into a rootfs and optional naked ISO production. Require pinned inputs, isolated builders, artifact provenance, cleanup tests and explicit build authorization. |
| [eggs-gui](https://github.com/Interested-Deving-1896/eggs-gui) | Multi-frontend UI (Go daemon, BubbleTea TUI, NodeGUI desktop, NiceGUI web) | **Keep as independent client project** | README describes a daemon-mediated UI with protocol definitions. Integrate through a documented stable API/CLI protocol only; do not merge frontend code into the integrations catalogue. Review daemon authentication, local socket/network exposure and privilege separation. |
| [penguins-distrobuilder](https://github.com/Interested-Deving-1896/penguins-distrobuilder) | Likely distribution builder | **Deferred; implementation/README inspection needed** | README remains a generated placeholder. Repository tree has CI/build scaffolding, but the reviewed evidence does not yet establish supported distros, outputs, or a stable contract. |
| [penguins-eggs-book](https://github.com/Interested-Deving-1896/penguins-eggs-book) | Documentation/book source and publishing automation | **Keep as documentation companion; workflow scope review** | README describes chapters/media plus automation for mirroring/importing repositories, GitLab storage scans, quota monitoring and PR automation. Book content is not runtime integration. Review workflows separately because some have broad repository and token permissions. |
| [penguins-over-the-air](https://github.com/Interested-Deving-1896/penguins-over-the-air) | OTA project candidate | **Deferred; security and purpose review** | README is a generated placeholder. Before any integration, establish protocol, update metadata/signatures, rollback, target authorization, transport security and failure recovery. |
| [penguins-recovery](https://github.com/Interested-Deving-1896/penguins-recovery) | Modular recovery-image builders and recovery tools | **Separate optional recovery product; high-priority contract review** | README and Makefile describe Debian/Arch/UKI/verified-UKI builders, bootloader packaging, ISO adaptation, Btrfs rescue and partition expansion. Several targets invoke sudo or mutate disks. Keep independent; require explicit operator confirmation, device allowlists, dry-run/check modes, signing-key isolation and recovery/rollback tests. The README does not identify a license, so resolve licensing before reuse. |

## Cross-repository comparisons

### Deno generations

eggs-of-deno and denos-eggs must remain separate records. Their READMEs describe different stages: a broad experimental remastering product versus a work-in-progress CLI mock-up. Compare commit history, source overlap and ownership before considering any consolidation. No merge or rename is proposed.

### GUI projects

eggs-gui and the already-registered penguins-gui remain separate. eggs-gui describes a multi-frontend daemon architecture; the existing catalogue describes penguins-gui as an independent Go/Fyne CLI client. Do not infer they are duplicates. Compare APIs, protocol definitions, UI stacks and history in a dedicated review.

### Package distribution

penguins-eggs-repo has concrete repository/archive contents and public-key material; penguins-eggs-ppa has a placeholder README and no detected license. Do not combine them or configure either as a trusted package source until their exact relationship, signing, key custody and publishing provenance are verified.

### Suite versus integrations

Penguins-Eggs-Suite should be evaluated as a possible top-level operator/control-plane composition. penguins-eggs-integrations should remain the reusable contract/catalogue layer. The Suite may consume the catalogue, but the catalogue should not absorb the Suite or become a second product core.

## Recommended order of follow-up work

1. Resolve eggs-ai identity and the purpose of penguins-eggs-prefix, penguins-eggs-ppa, penguins-distrobuilder and penguins-over-the-air.
2. Inspect penguins-pivot end-to-end and specify a narrow, versioned adapter contract before any execution.
3. Review penguins-eggs-stage3 and penguins-recovery in isolated build/test environments; no host or disk mutation during catalogue work.
4. Audit penguins-eggs-audit and penguins-eggs-book workflow permissions/triggers independently of their application roles.
5. Compare Deno and GUI histories/interfaces without merging repositories.
6. For any accepted contract, pin exact commit SHA, record license and provenance, define compatibility, create contract tests, and require explicit activation by the consuming product.

## Non-actions and guardrails

- No candidate source code was copied, vendored, installed, executed or activated.
- No dependencies, releases, package sources, secrets or workflow settings were changed.
- No OTA, recovery, package publishing, repository mirroring or privileged build was triggered.
- No upstream pieroproietti repository was modified.
- No candidate is promoted to an executable plugin by this report.
