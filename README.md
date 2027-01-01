# penguins-eggs-integrations

A TypeScript integration library and companion configuration for extending Penguins-Eggs across six domains. The integration specification tracks a wider target of 31 related projects; that target inventory must not be confused with 31 production-ready or automatically activated adapters.

## What this repository provides

The package exposes opt-in modules. Exporting a class or hook does not install it into Penguins-Eggs, run it during ISO production, enable a daemon, or authorize network publication. A downstream Penguins-Eggs change must deliberately call the relevant hook and provide its execution adapter.

| Domain | Current public API / repository assets |
|---|---|
| Distribution | `LfsTracker`, `lfsAfterProduce`, `OpengistSharing`; Gogs/Giftless deployment assets |
| Decentralized distribution | `BrigPublisher`, `LfsIpfsSetup`, `IpgitRemote`, IPFS mirror scripts |
| Configuration management | `WardrobeMount`, `WardrobeBrowse`, `WardrobeMerge`, `WardrobeRead` |
| Build infrastructure | `StOutput`, `BtrfsSnapshot`, explicit pre/post-produce hooks |
| Development workflow | TypeScript workflow definitions and workflow generation |
| Packaging | `DirDownloader`, GitPack installer and release-downloader assets |

The exact project inventory, intended interfaces and acceptance criteria are in [INTEGRATION-SPEC.md](INTEGRATION-SPEC.md). Some entries remain planned, experimental, documentation-only, or dependent on external services. Review the source and tests for a component's actual behavior before enabling it.

## Requirements

- Node.js 20 or newer
- npm
- External tools only when the corresponding adapter is deliberately used (for example Git LFS, Brig/IPFS, Btrfs utilities, OpenSSL or System Transparency tools)

## Build and test

From this repository:

```bash
npm ci
npm run build
npm test
npm run validate
```

The CLI is available after the package build:

```bash
node bin/cli.js info
node bin/cli.js validate
node bin/cli.js generate-workflows .github/workflows
```

The workflow-generation command writes files into the selected directory. Review its output before committing or enabling generated workflows.

## Importing the library

```ts
import { LfsTracker } from 'penguins-eggs-integrations/distribution'
import { BrigPublisher } from 'penguins-eggs-integrations/decentralized'
import { WardrobeRead } from 'penguins-eggs-integrations/config-management'
import { StOutput, BtrfsSnapshot } from 'penguins-eggs-integrations/build-infra'
import { generateWorkflows } from 'penguins-eggs-integrations/dev-workflow'
import { DirDownloader } from 'penguins-eggs-integrations/packaging'
```

Use the smallest required module and supply the execution adapter explicitly. Do not assume that importing the package activates a feature.

## Safety and activation boundaries

- **Git LFS:** tracking is disabled by default. Automatic remote publication is separately disabled by default. A caller must explicitly enable tracking; pushing requires a separate explicit configuration decision.
- **IPFS/Brig:** the integration and automatic publication both default to disabled. Explicit Brig publication requires `enabled: true`; actual use still requires a running, configured Brig/IPFS service and review of the remote and pinning destinations.
- **LFS-IPFS:** repository configuration and global Git configuration are separate explicit operations. The `verify()` helper is a read-only readiness check; it does not perform a test push or pull.
- **Btrfs snapshots:** snapshot creation and deletion can require root privileges and alter filesystem state. Do not run these operations on a host or recovery target without a separately reviewed plan and backup. The rollback helper only prepares a separate snapshot; it does not switch the active root.
- **System Transparency output:** ISO mounting, signing and packaging require a controlled builder and careful signing-key custody. Do not use production signing keys in ordinary CI.
- **External services and publication:** IPFS, Gogs, Git LFS, pinning services and remote repositories are not contacted by tests. Enable external writes only after reviewing credentials, destination, retention and rollback behavior.

The test suite uses mocks for privileged and network-facing commands. Passing tests do not prove compatibility with a real distro image, daemon, filesystem, signing infrastructure or remote service.

## Development and change policy

Changes are developed in reviewable branches and pull requests. Keep companion repositories independent unless an explicit downstream integration is implemented and tested. Do not push to the upstream `pieroproietti` repositories until the generational and All-features work is fully merged and separately authorized.

## CI

The repository's GitHub Actions validate the TypeScript build and Mocha tests, lint workflow/configuration YAML, validate workflow schemas, check pinned action references and run the dependency audit. The dependency audit is intended to fail on any reported vulnerability.

## Mirror chain

This repository is maintained in [Interested-Deving-1896/penguins-eggs-integrations](https://github.com/Interested-Deving-1896/penguins-eggs-integrations) and mirrored downstream:

```
Interested-Deving-1896/penguins-eggs-integrations
  -> OpenOS-Project-OSP/penguins-eggs-integrations
  -> OpenOS-Project-Ecosystem-OOC/penguins-eggs-integrations
```

## License

MIT. See [LICENSE](LICENSE).
