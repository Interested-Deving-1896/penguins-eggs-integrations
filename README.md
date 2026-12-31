[update-readmes]   Mode: rewrite — migrating to template structure...
# penguins-eggs-integrations

[![Built with Ona](https://ona.com/build-with-ona.svg)](https://app.ona.com/#https://github.com/Interested-Deving-1896/penguins-eggs-integrations) [![KDE Eco](https://img.shields.io/badge/KDE%20Eco-certified-brightgreen?logo=kde&logoColor=white&style=flat-square)](https://eco.kde.org/) [![Blue Angel](https://img.shields.io/badge/Blue%20Angel-DE--UZ%20215-0055a4?style=flat-square)](https://www.blauer-engel.de/en/certification/criteria)



<!-- AI:start:what-it-does -->
A TypeScript integration library and plugin collection for extending Penguins-Eggs workflows. The repository contains reusable modules for distribution, decentralized storage, configuration management, build infrastructure, developer workflows, and packaging. The published package targets Node.js 20 or newer; see the implementation and validation notes below before treating any catalogue entry as an operationally supported integration.
<!-- AI:end:what-it-does -->

## Architecture

<!-- AI:start:architecture -->
The package exposes six public domain entry points, plus a root export that re-exports the supported API surface:

| Domain | Public package subpath | Representative exports |
|---|---|---|
| Distribution | `penguins-eggs-integrations/distribution` | `LfsTracker`, `loadLfsConfig`, `saveLfsConfig`, `lfsAfterProduce`, `OpengistSharing` |
| Decentralized | `penguins-eggs-integrations/decentralized` | `BrigPublisher`, `loadIpfsConfig`, `saveIpfsConfig`, `LfsIpfsSetup`, `IpgitRemote` |
| Configuration management | `penguins-eggs-integrations/config-management` | `WardrobeMount`, `WardrobeBrowse`, `WardrobeMerge`, `WardrobeRead` |
| Build infrastructure | `penguins-eggs-integrations/build-infra` | `StOutput`, `BtrfsSnapshot`, `btrfsBeforeProduce`, `btrfsAfterProduce` |
| Developer workflow | `penguins-eggs-integrations/dev-workflow` | `generateWorkflows`, `ciWorkflow`, `releaseWorkflow`, `isoTestWorkflow` |
| Packaging | `penguins-eggs-integrations/packaging` | `DirDownloader` |

The root package entry point re-exports these domain APIs. The package export map and `src/index.ts` are the authoritative list of currently exported symbols. The [architecture overview](ARCHITECTURE.md), [integration specification](INTEGRATION-SPEC.md), and [project catalogue](PROJECT-CATALOG.md) provide broader design and inventory context.

**Status distinction:** the catalogue and specification include candidate projects and proposed integration points. Listing a project or describing a proposed command does not mean that the external project is bundled, that the proposed command exists in Penguins-Eggs core, or that the integration has passed runtime qualification. Verify the actual exported API, implementation, configuration, and tests before relying on a capability.
<!-- AI:end:architecture -->

## Install

<!-- Add installation instructions here. This section is yours — the AI will not modify it. -->

```bash
git clone https://github.com/Interested-Deving-1896/penguins-eggs-integrations.git
cd penguins-eggs-integrations
```

## Usage

<!-- Add usage examples here. This section is yours — the AI will not modify it. -->

## Configuration

<!-- Document configuration options here. This section is yours — the AI will not modify it. -->

## CI

<!-- AI:start:ci -->
The package requires Node.js `>=20` and provides these local validation commands:

```bash
npm ci
npm run build       # TypeScript compilation
npm test            # Mocha suite (test/**/*.test.ts)
npm run validate    # structural shell checks for plugin, test, and documentation files
```

`npm run validate` is a structural check; it is not a substitute for the TypeScript build or test suite. `npm run prepublishOnly` runs the build and tests. The exact jobs enabled in hosted CI are defined by the workflow files in `.github/workflows/`; skipped or conditional jobs should not be interpreted as passing runtime qualification.
<!-- AI:end:ci -->

## Mirror chain

<!-- AI:start:mirror-chain -->
This repo is maintained in [`Interested-Deving-1896/penguins-eggs-integrations`](https://github.com/Interested-Deving-1896/penguins-eggs-integrations) and mirrored through:

```
Interested-Deving-1896/penguins-eggs-integrations  ──►  OpenOS-Project-OSP/penguins-eggs-integrations  ──►  OpenOS-Project-Ecosystem-OOC/penguins-eggs-integrations
```

Changes flow downstream automatically via the hourly mirror chain in
[`fork-sync-all`](https://github.com/Interested-Deving-1896/fork-sync-all).
Direct commits to OSP or OOC are detected and opened as PRs back to `Interested-Deving-1896`.
<!-- AI:end:mirror-chain -->

## Contributors

<!-- AI:start:contributors -->
| Contributor | Commits |
|---|---|
| [@Interested-Deving-1896](https://github.com/Interested-Deving-1896) | 133 |
<!-- AI:end:contributors -->

## Origins

<!-- AI:start:origins -->
_Original project — no upstream influences recorded._
<!-- AI:end:origins -->

## Resources

<!-- AI:start:resources -->
_No additional resource files found._
<!-- AI:end:resources -->

## Accessibility

<!-- AI:start:accessibility -->
This repo uses automated accessibility auditing via `check-accessibility.yml`.

Checks include: CODEOWNERS ownership coverage, README screen-reader compatibility,
WCAG 2.1 AA HTML compliance, audio overview (espeak-ng), and Braille output (liblouis).




Run the [Check Accessibility](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/actions/workflows/check-accessibility.yml)
workflow to generate the first report and accessibility artifacts.
See the [W3C Web Content Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/standards-guidelines/wcag/)
for the underlying accessibility reference.
<!-- AI:end:accessibility -->

## License

<!-- AI:start:license -->
[MIT](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/blob/master/LICENSE) © 2026 [Interested-Deving-1896](https://github.com/Interested-Deving-1896)
<!-- AI:end:license -->
