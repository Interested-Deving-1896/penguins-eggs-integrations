# penguins-eggs-integrations

[![Built with Ona](https://ona.com/build-with-ona.svg)](https://app.ona.com/#https://github.com/Interested-Deving-1896/penguins-eggs-integrations) [![KDE Eco](https://img.shields.io/badge/KDE%20Eco-certified-brightgreen?logo=kde&logoColor=white&style=flat-square)](https://eco.kde.org/) [![Blue Angel](https://img.shields.io/badge/Blue%20Angel-DE--UZ%20215-0055a4?style=flat-square)](https://www.blauer-engel.de/en/certification/criteria)

Shared integration adapters and generation-aware migration planning for the Penguins-eggs ecosystem.

## Architecture

The repository provides optional integration adapters across distribution, decentralized distribution, configuration management, build infrastructure, development workflow, and packaging. It also exports a read-only Generation Migration Engine (GME) planning library.

The first-party generation repositories remain independent consumers:
- [penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs)
- [oa-tools](https://github.com/Interested-Deving-1896/oa-tools)

The GME module validates versioned adapter descriptors, discovers compatible capabilities, and creates deterministic migration/back-port plans. It does not execute adapters or modify repositories. Product hosts retain migration authorization, conflict policy, workspace writes, rollback, and final validation. See [GME documentation](docs/GME.md).

## Install

```bash
git clone https://github.com/Interested-Deving-1896/penguins-eggs-integrations.git
cd penguins-eggs-integrations
```

## Usage

```ts
import { createMigrationPlan } from 'penguins-eggs-integrations/gme'
```

## CI

Run `npm test`, `npm run test:gme`, and `npm run build`.

## Mirror chain

This repo is maintained in [Interested-Deving-1896/penguins-eggs-integrations](https://github.com/Interested-Deving-1896/penguins-eggs-integrations) and mirrored downstream through OpenOS-Project-OSP and OpenOS-Project-Ecosystem-OOC. Changes flow from the canonical Interested-Deving-1896 repository; upstream sources are not modified.

## License

[MIT](LICENSE) © 2026 Interested-Deving-1896
