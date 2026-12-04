# Companion Project Registry

This catalogue registers the 13 named repositories as independently versioned companion projects of the Penguins-eggs ecosystem. It does **not** make them runtime plugins, dependencies, or automatically executable components.

The machine-readable inventory is [`config/companion-projects.json`](config/companion-projects.json), validated against [`schemas/companion-projects.schema.json`](schemas/companion-projects.schema.json). Each entry records its default branch and the exact commit inspected for this initial inventory. These commit pins are review baselines, not automatic update instructions.

The broader owner-profile discovery snapshot is maintained separately in [docs/PROFILE-REPOSITORY-DISCOVERY.md](docs/PROFILE-REPOSITORY-DISCOVERY.md) and [`config/profile-repository-search.json`](config/profile-repository-search.json). It records all repositories returned by the supplied `Penguins-eggs` profile search, including core generations and candidates not yet accepted into this companion registry. Discovery does not imply integration or activation.

## Companion projects

| Project | Purpose | Relationship / integration mode | Initial status |
|---|---|---|---|
| [penguins-packs](https://github.com/Interested-Deving-1896/penguins-packs) | Native distribution packages | External packaging/build tool | Catalogued; packaging remains separately operated |
| [penguins-secrets](https://github.com/Interested-Deving-1896/penguins-secrets) | Encrypted local secrets volume CLI (`s4`) | Standalone security tool | Security review required; vault data is out of scope |
| [perrisbrewery](https://github.com/Interested-Deving-1896/perrisbrewery) | Debian package generation and maintainer scripts | Developer packaging helper | Catalogued; review templates and scripts before use |
| [get-eggs](https://github.com/Interested-Deving-1896/get-eggs) | One-command installation/bootstrap | User-invoked installer | Catalogued; no automatic privileged install |
| [penguins-tailor](https://github.com/Interested-Deving-1896/penguins-tailor) | Costume/wardrobe management and application | Standalone CLI consumer | Contract and privileged-operation review required |
| [DeepInfer](https://github.com/Interested-Deving-1896/DeepInfer) | DeepSeek large-model inference framework | Optional external inference candidate | Hardware, runtime and license review required |
| [penguins-chef](https://github.com/Interested-Deving-1896/penguins-chef) | Recipe-driven system provisioning and customization | Standalone provisioning CLI | Contract and recipe-execution review required |
| [terminal-system](https://github.com/Interested-Deving-1896/terminal-system) | AI-assisted developer terminal | Operator-invoked developer tool | Catalogued; never auto-invoked by runtime |
| [forge](https://github.com/Interested-Deving-1896/forge) | Project/tool collection with distro and Git helpers | Inventory-only pending clearer contract | Purpose review required |
| [penguins-wardrobe](https://github.com/Interested-Deving-1896/penguins-wardrobe) | Costume/accessory YAML and sysroot content | Versioned data source | Data-contract and untrusted-input review required |
| [penguins-blog](https://github.com/Interested-Deving-1896/penguins-blog) | Documentation and blog | Documentation site/content | Catalogued; no runtime relationship |
| [penguins-census](https://github.com/Interested-Deving-1896/penguins-census) | Aggregated usage telemetry service | Opt-in external service | Privacy review and explicit consent required |
| [penguins-gui](https://github.com/Interested-Deving-1896/penguins-gui) | Independent desktop GUI using the public eggs CLI | Independent CLI client | Public CLI/protocol contract review required |

## Relationship boundaries

- **Keep source repositories independent.** Preserve commit history, release lifecycle, issue tracking, maintainers and repository-specific CI. Do not vendor or flatten these projects into this repository.
- **Do not infer runtime plugin status from registration.** This catalogue is inventory metadata only. No project is loaded, installed, invoked, published or deployed by being listed here.
- **Use explicit contracts.** Runtime-facing integrations, if later approved, must use documented and versioned CLI, protocol, data or service interfaces. Prefer stable CLI boundaries over importing private implementation details.
- **Pin reproducibly.** The recorded `pinned_revision` is the exact commit inspected for this inventory. Any update must be an intentional reviewed change.
- **Treat system mutation as privileged.** Provisioning, costume application, package installation, repository changes and boot/GRUB operations require explicit operator action, validated inputs, a reviewable plan and suitable dry-run behavior.
- **Protect secrets.** The secrets project is not an integration data source. Never expose secret files, encrypted-volume contents, keys or passphrases to eggs, this registry, CI logs, telemetry or AI agents.
- **Protect privacy.** Census participation must be explicit and opt-in, with transparent payload, endpoint and retention behavior. Community profiles must remain distinct from telemetry.
- **Keep AI optional.** DeepInfer is not a required dependency. Any future use needs hardware/runtime compatibility checks, resource controls and model/license review.
- **Keep upstream read-only.** This work targets the Interested-Deving-1896 repositories only. It does not authorize writes to pieroproietti upstream repositories.

## Suggested relationship map

- **Build and delivery:** `penguins-packs`, `perrisbrewery`, `get-eggs`
- **System composition and customization:** `penguins-wardrobe` (data), `penguins-tailor` (wardrobe CLI), `penguins-chef` (recipe provisioning)
- **User/operator experience:** `penguins-gui` (public CLI client), `terminal-system` (developer terminal), `forge` (developer toolbox; contract pending)
- **Security and community services:** `penguins-secrets` (local vault), `penguins-census` (opt-in telemetry)
- **Optional compute:** `DeepInfer` (external inference candidate)
- **Documentation:** `penguins-blog`

These are architectural classifications based on the repository descriptions, README files and file inventories inspected for this change. They are not assertions that cross-repository adapters or end-to-end runtime workflows have already been implemented.

## Validation and next steps

Validate the JSON file against the schema before consuming it. A future runtime manifest should be designed separately under the host-contract and source-of-truth decisions tracked in [issue #18](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/issues/18). Do not promote catalogue entries into executable plugins until each project has an owner-approved interface, compatibility policy, security review and tests.
