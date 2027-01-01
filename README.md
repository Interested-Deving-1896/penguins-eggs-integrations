# penguins-eggs-integrations

[![Built with Ona](https://ona.com/build-with-ona.svg)](https://app.ona.com/#https://github.com/Interested-Deving-1896/penguins-eggs-integrations) [![KDE Eco](https://img.shields.io/badge/KDE%20Eco-certified-brightgreen?logo=kde&logoColor=white&style=flat-square)](https://eco.kde.org/) [![Blue Angel](https://img.shields.io/badge/Blue%20Angel-DE--UZ%20215-0055a4?style=flat-square)](https://www.blauer-engel.de/en/certification/criteria)

<!-- AI:start:what-it-does -->
Shared integration adapters and a read-only Generation Migration Engine (GME) planning library for the Penguins-eggs ecosystem.
<!-- AI:end:what-it-does -->

## Integration lifecycle and safety

The catalogue and adapter prototypes do not imply that a companion project is
installed, enabled, production-ready, or invoked by Penguins-Eggs core.
Integrations start inactive and require source review, explicit approval,
least-privilege execution, and environment-specific verification.

See [the integration lifecycle and safety contract](docs/INTEGRATION-LIFECYCLE-AND-SAFETY.md),
the [machine-readable manifest schema](schemas/integration-manifest.schema.json),
and its [non-activating example](examples/integration-manifest.example.json). A valid manifest is descriptive, not authorization.

## Architecture

<!-- AI:start:architecture -->
The package exposes six integration-domain entry points, plus a root entry point that re-exports their supported public API:

| Domain | Public package subpath | Representative exports |
|---|---|---|
| Distribution | `penguins-eggs-integrations/distribution` | `LfsTracker`, `loadLfsConfig`, `saveLfsConfig`, `lfsAfterProduce`, `OpengistSharing` |
| Decentralized | `penguins-eggs-integrations/decentralized` | `BrigPublisher`, `loadIpfsConfig`, `saveIpfsConfig`, `LfsIpfsSetup`, `IpgitRemote` |
| Configuration management | `penguins-eggs-integrations/config-management` | `WardrobeMount`, `WardrobeBrowse`, `WardrobeMerge`, `WardrobeRead` |
| Build infrastructure | `penguins-eggs-integrations/build-infra` | `StOutput`, `BtrfsSnapshot`, `btrfsBeforeProduce`, `btrfsAfterProduce` |
| Developer workflow | `penguins-eggs-integrations/dev-workflow` | `generateWorkflows`, `ciWorkflow`, `releaseWorkflow`, `isoTestWorkflow` |
| Packaging | `penguins-eggs-integrations/packaging` | `DirDownloader` |

The package also exports the reusable GME planner and declarative adapter-registration bridge through `penguins-eggs-integrations/gme` and `penguins-eggs-integrations/gme-adapter`. The root package entry point re-exports these APIs. The `exports` map in [package.json](package.json) and [src/index.ts](src/index.ts) are authoritative for public package paths and symbols.

The repository provides a reusable GME planning library for the independent first-party generation consumers:
- [penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs)
- [oa-tools](https://github.com/Interested-Deving-1896/oa-tools)

GME validates versioned adapter descriptors, discovers generation-compatible capabilities, and creates deterministic migration/back-port plans. It does not execute adapters or modify repositories. Product hosts retain migration authorization, conflict policy, workspace writes, rollback, and final validation. See [GME documentation](docs/GME.md).

**Implementation status:** catalogue entries and proposed integration points are not proof of runtime support. A listed project is not necessarily bundled, installed, invoked by Penguins-Eggs core, or qualified for production use. Verify the exported API, implementation, configuration, and tests before relying on a capability.
<!-- AI:end:architecture -->

## Install

```bash
git clone https://github.com/Interested-Deving-1896/penguins-eggs-integrations.git
cd penguins-eggs-integrations
```

## Usage

Import the shared planner and, when registering adapter metadata, the rich descriptor validator:

```ts
import { createMigrationPlan } from 'penguins-eggs-integrations/gme'
import { validateGmeAdapterDescriptor, toGmePlannerDescriptor } from 'penguins-eggs-integrations/gme-adapter'
```

## Configuration

The registration validator checks declarative metadata only; it never imports or executes an adapter. `toGmePlannerDescriptor` bridges validated registration metadata into the compact planner contract. The host must explicitly supply adapter version and idempotency facts that are not present in the registration schema; lossy transformations are conservatively downgraded and side effects are mapped to the strongest planner classification. The bridge is still planning-only and never grants execution permission. See the [rich GME adapter registration schema](schemas/gme-adapter.schema.json), the [compact planner-input schema](schemas/gme-planner-adapter.schema.json), and [GME documentation](docs/GME.md).

## CI

<!-- AI:start:ci -->
The package requires Node.js `>=20`. From a clean checkout, run:

```bash
npm ci
npm run build       # TypeScript compilation
npm test            # Mocha test suite
npm run test:gme    # Focused GME and adapter-contract tests
npm run validate    # Structural shell validation
```

`npm run validate` is a structural check, not a substitute for the TypeScript build or test suite. `npm run prepublishOnly` runs the build and tests. Hosted checks and their conditional/skipped jobs are defined in `.github/workflows/`; a skipped job is not runtime qualification.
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
