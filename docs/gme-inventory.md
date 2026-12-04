# GME integration inventory (baseline)

This inventory records the public TypeScript exports visible in the current integrations branch. It is an inventory of integration surface area, **not** a claim that any integration is compatible between Penguins-Eggs generations.

## Evidence boundary

- Source of truth: the repository's `src/index.ts` and the six domain barrel files under `src/*/index.ts`.
- Generation-specific source and target manifests have not yet been supplied for these integrations.
- Therefore every migration direction and semantic mapping is currently **unknown / manual review**.
- Do not infer compatibility from a matching export name, plugin description, or the existence of a public API.
- No adapter entrypoint is registered by this inventory. Discovery remains read-only and must not load plugin code.

## Public export inventory

| Domain | Public exports observed | GME status |
|---|---|---|
| Distribution | `LfsTracker`, `loadLfsConfig`, `saveLfsConfig`, `lfsAfterProduce`, `OpengistSharing`, `ILfsConfig` | Inventory only; mapping unknown |
| Decentralized distribution | `BrigPublisher`, `BrigPublishResult`, `loadIpfsConfig`, `saveIpfsConfig`, `LfsIpfsSetup`, `IIpfsConfig`, `IpgitRemote` | Inventory only; mapping unknown |
| Configuration management | `WardrobeMount`, `MountOptions`, `WardrobeBrowse`, `GitFsBackend`, `WardrobeMerge`, `MergeSource`, `WardrobeRead`, `WardrobeEntry`, `CostumeInfo` | Inventory only; mapping unknown |
| Build infrastructure | `StOutput`, `StDescriptor`, `StSignResult`, `BtrfsSnapshot`, `Snapshot`, `btrfsBeforeProduce`, `btrfsAfterProduce` | Inventory only; mapping unknown |
| Development workflow | `generateWorkflows`, `ciWorkflow`, `releaseWorkflow`, `isoTestWorkflow` | Inventory only; mapping unknown |
| Packaging | `DirDownloader`, `DirDownloadOptions` | Inventory only; mapping unknown |

The root barrel also exports the GME planning API: `validateAdapterDescriptor`, `discoverAdapters`, `createMigrationPlan`, and the associated descriptor/request/plan types.

## Evidence required before declaring a mapping

For each candidate capability and each direction independently, record:

1. Source and target generation IDs, versions, immutable revisions, and relevant manifest paths.
2. The concrete implementation/API on both sides, including call signatures and configuration/data shape.
3. Runtime and build dependencies, distro/architecture constraints, and feature gates.
4. Side effects, filesystem/network/process access, privilege requirements, and whether a genuine dry-run exists.
5. Semantic differences, lossiness, defaults, ordering, error behavior, and unsupported cases.
6. Fixture-backed forward and reverse tests. A reverse mapping must be evidenced independently; it is never presumed to be the inverse.
7. Provenance fields linking the plan to source evidence, adapter version, and fixture/test revision.

Until that evidence exists, descriptors should omit unsupported claims and the planner should return manual review rather than infer a portable migration.
