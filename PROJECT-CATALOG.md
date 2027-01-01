# Project Catalog

All 31 projects integrated with Penguins-Eggs, organized by domain.

## Distribution & Hosting

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| git-lfs/git-lfs | Git extension for versioning large files | Go | 14.1k | https://github.com/git-lfs/git-lfs |
| git-lfs/lfs-test-server | Standalone Git LFS test server | Go | 783 | https://github.com/git-lfs/lfs-test-server |
| datopian/giftless | Pluggable Git LFS server (S3/GCS/Azure) | Python | 166 | https://github.com/datopian/giftless |
| gogs/gogs | Self-hosted Git service | Go | 47.5k | https://github.com/gogs/gogs |
| thomiceli/opengist | Self-hosted pastebin powered by Git | Go | 3k | https://github.com/thomiceli/opengist |

## Decentralized Distribution (IPFS)

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| sahib/brig | File sync on IPFS with git-like interface | Go | 576 | https://github.com/sahib/brig |
| sameer/git-lfs-ipfs | Git LFS custom transfer agent for IPFS | Rust | 62 | https://github.com/sameer/git-lfs-ipfs |
| whyrusleeping/git-ipfs-rehost | Rehost git repos on IPFS | Shell | 203 | https://github.com/whyrusleeping/git-ipfs-rehost |
| meyer1994/ipgit | Git remote endpoint backed by IPFS | Python | 72 | https://github.com/meyer1994/ipgit |

## Configuration Management (GitFS variants)

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| presslabs/gitfs | FUSE filesystem with auto-commit to git | Python | 2.6k | https://github.com/presslabs/gitfs |
| presslabs/gitfs-builder | Debian package builder for gitfs | Makefile | 4 | https://github.com/presslabs/gitfs-builder |
| dsxack/gitfs | FUSE filesystem for browsing git revisions | Go | 13 | https://github.com/dsxack/gitfs |
| jmillikin/gitfs | FUSE filesystem for git repos (by tag/commit) | Rust | 5 | https://github.com/jmillikin/gitfs |
| centic9/JGitFS | Java FUSE filesystem for git repos | Java | 34 | https://github.com/centic9/JGitFS |
| forensicanalysis/gitfs | Go io/fs.FS interface for git repos | Go | 17 | https://github.com/forensicanalysis/gitfs |
| gravypod/gitfs | FUSE+NFS read-only mount for git repos | Go | 18 | https://github.com/gravypod/gitfs |

## Build Infrastructure

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| system-transparency | Verified, reproducible server boot images | Go | 91 | https://github.com/system-transparency/system-transparency |
| koo5/BtrFsGit | Git-like workflows for BTRFS snapshots | Python | 4 | https://github.com/koo5/BtrFsGit |
| robinst/git-merge-repos | Merge git repos preserving history | Java | 144 | https://github.com/robinst/git-merge-repos |
| swingbit/mergeGitRepos | Python script to merge git repos | Python | 5 | https://github.com/swingbit/mergeGitRepos |

## Development Workflow & CI

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| linear-b/gitstream | YAML-based PR workflow automation | Python | 326 | https://github.com/linear-b/gitstream |
| jfrog/frogbot | Git repo security vulnerability scanner | Go | 356 | https://github.com/jfrog/frogbot |
| jesseduffield/lazygit | Terminal UI for git | Go | 73.2k | https://github.com/jesseduffield/lazygit |
| avimehenwal/git-insight | Terminal git repo analytics | Shell | 29 | https://github.com/avimehenwal/git-insight |
| ddddami/git-swift | Interactive fuzzy branch switcher | Go | 7 | https://github.com/ddddami/git-swift |
| emmanuelnk/github-actions-workflow-ts | Write GH Actions in TypeScript | TypeScript | 152 | https://github.com/emmanuelnk/github-actions-workflow-ts |
| tsirysndr/fluent-github-actions | Deno-based GH Actions generator | TypeScript | 4 | https://github.com/tsirysndr/fluent-github-actions |
| ForbesLindesay/github-actions-workflow-builder | TypeScript GH Actions builder | TypeScript | 14 | https://github.com/ForbesLindesay/github-actions-workflow-builder |

## Packaging & Installation

| Project | Description | Language | Stars | URL |
|---|---|---|---|---|
| dominiksalvet/gitpack | Git-based package manager (POSIX shell) | Shell | 112 | https://github.com/dominiksalvet/gitpack |
| RaduAnPlay/Github-paser | Bash script to download GitHub releases | Shell | 1 | https://github.com/RaduAnPlay/Github-paser |
| Alex313031/github-directory-downloader | Download subdirectories from GitHub repos | TypeScript | 3 | https://github.com/Alex313031/github-directory-downloader |


## Core ecosystem repositories (not counted as third-party plugins)

These first-party repositories define the Penguins-eggs generations and consume the governed integration contracts. They remain separate product repositories; this registration does not vendor their source or claim that migration has occurred.

| Repository | Role | Integration relationship |
|---|---|---|
| [Interested-Deving-1896/penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs) | Core/legacy Penguins-eggs product generation | Owns its host API and product semantics; consumes compatible, pinned integrations. |
| [Interested-Deving-1896/oa-tools](https://github.com/Interested-Deving-1896/oa-tools) | Newer Penguins-eggs generation/tooling line | Owns its generation-specific API and semantics; consumes compatible, pinned integrations and participates in GME migration/back-port planning. |

### Generation ownership and migration boundary

- This repository owns reusable adapters, capability descriptors, compatibility metadata, read-only discovery/planning inputs, and adapter contract tests.
- Each generation repository owns its product behavior, host API, migration authorization, worktree application, conflict resolution, rollback, and final product validation.
- GME plans migration and back-port directions; it does not execute adapters or write to either generation repository.
- Forward and reverse compatibility are assessed independently. Unsupported or lossy mappings remain explicit manual-review blockers.
- The two generation repositories are consumers, not additions to the 31 third-party plugin count above.

## Independently Maintained Penguins-Eggs Companion Projects

The following 13 repositories are part of the wider Penguins-eggs ecosystem but remain independent projects. Their registration is inventory-only: it does not imply plugin activation, runtime dependencies, vendoring, automatic installation or execution. See [COMPANION-PROJECTS.md](COMPANION-PROJECTS.md) and the machine-readable [companion project registry](config/companion-projects.json) for descriptions, pinned inspection revisions and security boundaries.

| Project | Domain | Relationship |
|---|---|---|
| [penguins-packs](https://github.com/Interested-Deving-1896/penguins-packs) | Packaging | Native distribution package build workflows |
| [penguins-secrets](https://github.com/Interested-Deving-1896/penguins-secrets) | Security | Standalone encrypted local secrets-volume utility; contents never enter integrations |
| [perrisbrewery](https://github.com/Interested-Deving-1896/perrisbrewery) | Packaging | Debian package builder and maintainer-script tooling |
| [get-eggs](https://github.com/Interested-Deving-1896/get-eggs) | Installation | User-invoked bootstrap installer |
| [penguins-tailor](https://github.com/Interested-Deving-1896/penguins-tailor) | Configuration | Wardrobe/costume CLI consumer and applier |
| [DeepInfer](https://github.com/Interested-Deving-1896/DeepInfer) | Optional AI/compute | External inference candidate; not a default dependency |
| [penguins-chef](https://github.com/Interested-Deving-1896/penguins-chef) | Provisioning | Recipe-driven system composition and customization |
| [terminal-system](https://github.com/Interested-Deving-1896/terminal-system) | Developer tooling | Operator-invoked AI-assisted terminal |
| [forge](https://github.com/Interested-Deving-1896/forge) | Developer tooling | Project/tool collection; integration contract pending review |
| [penguins-wardrobe](https://github.com/Interested-Deving-1896/penguins-wardrobe) | Configuration data | Versioned costumes, accessories and sysroot content |
| [penguins-blog](https://github.com/Interested-Deving-1896/penguins-blog) | Documentation | Documentation and blog content |
| [penguins-census](https://github.com/Interested-Deving-1896/penguins-census) | Community service | Privacy-sensitive, explicitly opt-in telemetry service |
| [penguins-gui](https://github.com/Interested-Deving-1896/penguins-gui) | User interface | Independent desktop client of the public eggs CLI |

The existing 31-project third-party catalogue above is unchanged; companion repositories are tracked separately to preserve ownership and versioning boundaries.
