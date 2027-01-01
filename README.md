# penguins-eggs-integrations

[![AI agent ready](https://img.shields.io/badge/AI_agent-ready-2ea44f?style=flat-square)](https://github.com/Interested-Deving-1896/fork-sync-all/blob/main/DOCS/ai-agent-badges.md)
[![Open in Codex](https://img.shields.io/badge/Open_in-Codex-000000?style=flat-square&logo=openai&logoColor=white)](https://openai.com/codex/)
[![Open in Claude Code](https://img.shields.io/badge/Open_in-Claude_Code-d97757?style=flat-square&logo=anthropic&logoColor=white)](https://claude.ai/code)
[![Open in GitHub Copilot](https://img.shields.io/badge/Open_in-GitHub_Copilot-181717?style=flat-square&logo=githubcopilot&logoColor=white)](https://github.com/copilot)
[![Open in Cursor](https://img.shields.io/badge/Open_in-Cursor-111111?style=flat-square)](https://cursor.com/)
[![Use with Gemini CLI](https://img.shields.io/badge/Use_with-Gemini_CLI-4285f4?style=flat-square&logo=googlegemini&logoColor=white)](https://github.com/google-gemini/gemini-cli)
[![KDE Eco](https://img.shields.io/badge/KDE%20Eco-certified-brightgreen?logo=kde&logoColor=white&style=flat-square)](https://eco.kde.org/) [![Blue Angel](https://img.shields.io/badge/Blue%20Angel-DE--UZ%20215-0055a4?style=flat-square)](https://www.blauer-engel.de/en/certification/criteria)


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
The repository provides optional integration adapters across six domains: distribution, decentralized distribution, configuration management, build infrastructure, development workflow, and packaging.

It also exports a reusable GME planning library for the independent first-party generation consumers:
- [penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs)
- [oa-tools](https://github.com/Interested-Deving-1896/oa-tools)

GME validates versioned adapter descriptors, discovers generation-compatible capabilities, and creates deterministic migration/back-port plans. It does not execute adapters or modify repositories. Product hosts retain migration authorization, conflict policy, workspace writes, rollback, and final validation. See [GME documentation](docs/GME.md).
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
Run `npm run build`, `npm test`, or the focused `npm run test:gme`.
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
