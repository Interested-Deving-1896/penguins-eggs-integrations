# Penguins-eggs GitHub Profile Repository Discovery

**Snapshot date:** 2026-12-03  
**Source query:** [GitHub profile search for Penguins-eggs](https://github.com/Interested-Deving-1896?tab=repositories&q=Penguins-eggs&type=&language=&sort=)  
**Search query used:** user:Interested-Deving-1896 Penguins-eggs  
**Observed result set:** 24 repositories (page 2 returned no additional results)

This is a reproducible discovery snapshot of the repositories returned by the supplied profile search. It is not a declaration that every result is a runtime integration. The source repositories retain their own histories, releases, ownership and CI. No code is copied, installed, invoked or activated by this index.

## Result

- 24 search results observed.
- 1 result excluded from the companion list because it is this repository itself: penguins-eggs-integrations.
- 23 ecosystem repositories recorded below.
- 6 are already represented in the existing 13-project companion registry.
- 17 are new review candidates or core/product-generation entries.
- Existing companion projects not returned by this particular search remain in the original registry; this snapshot does not remove or supersede them.

## Repository inventory

| Repository | Default branch | Classification | Catalogue state |
|---|---|---|---|
| [penguins-eggs](https://github.com/Interested-Deving-1896/penguins-eggs) | all-features | Legacy core generation | Core generation |
| [Penguins-Eggs-Suite](https://github.com/Interested-Deving-1896/Penguins-Eggs-Suite) | main | Suite / control plane | New review candidate |
| [basket](https://github.com/Interested-Deving-1896/basket) | main | Artifact download and hosting | New review candidate |
| [eggs-ai](https://github.com/Interested-Deving-1896/eggs-ai) | main | Identity and purpose review | New review candidate |
| [eggs-of-deno](https://github.com/Interested-Deving-1896/eggs-of-deno) | main | Experimental generation | New review candidate |
| [penguins-pivot](https://github.com/Interested-Deving-1896/penguins-pivot) | main | Purpose review | New review candidate |
| [penguins-eggs-audit](https://github.com/Interested-Deving-1896/penguins-eggs-audit) | master | Audit and quality | New review candidate |
| [penguins-eggs-prefix](https://github.com/Interested-Deving-1896/penguins-eggs-prefix) | main | Purpose review | New review candidate |
| [penguins-eggs-repo](https://github.com/Interested-Deving-1896/penguins-eggs-repo) | main | Package repository and distribution | New review candidate |
| [penguins-eggs-ppa](https://github.com/Interested-Deving-1896/penguins-eggs-ppa) | master | Package archive | New review candidate |
| [denos-eggs](https://github.com/Interested-Deving-1896/denos-eggs) | main | Alternate runtime generation | New review candidate |
| [penguins-eggs-stage3](https://github.com/Interested-Deving-1896/penguins-eggs-stage3) | main | Build stage or generation | New review candidate |
| [eggs-gui](https://github.com/Interested-Deving-1896/eggs-gui) | master | Desktop user interface | New review candidate |
| [penguins-distrobuilder](https://github.com/Interested-Deving-1896/penguins-distrobuilder) | main | Distribution build engine | New review candidate |
| [penguins-blog](https://github.com/Interested-Deving-1896/penguins-blog) | master | Documentation and publication | Already in companion registry |
| [penguins-eggs-book](https://github.com/Interested-Deving-1896/penguins-eggs-book) | main | Documentation book and automation | New review candidate |
| [penguins-over-the-air](https://github.com/Interested-Deving-1896/penguins-over-the-air) | main | Over-the-air update | New review candidate |
| [penguins-recovery](https://github.com/Interested-Deving-1896/penguins-recovery) | main | System recovery | New review candidate |
| [get-eggs](https://github.com/Interested-Deving-1896/get-eggs) | main | Bootstrap installer | Already in companion registry |
| [penguins-chef](https://github.com/Interested-Deving-1896/penguins-chef) | main | Recipe-driven provisioning | Already in companion registry |
| [penguins-packs](https://github.com/Interested-Deving-1896/penguins-packs) | master | Distribution packaging | Already in companion registry |
| [penguins-census](https://github.com/Interested-Deving-1896/penguins-census) | main | Community telemetry | Already in companion registry |
| [penguins-gui](https://github.com/Interested-Deving-1896/penguins-gui) | main | Desktop user interface | Already in companion registry |

Excluded self-result: Interested-Deving-1896/penguins-eggs-integrations.

## Important identity and overlap findings

- **eggs-ai needs identity reconciliation.** Its repository README currently identifies the project as immutable-linux-framework, including the title and clone instructions. It must not be treated as an eggs AI component until the repository identity and intended role are confirmed.
- **eggs-gui and penguins-gui are separate repositories.** They remain separate entries until their lineage, responsibilities and intended future status are established.
- **eggs-of-deno and denos-eggs are separate repositories.** The former README describes an experimental Deno rewrite; the latter needs its own code-level review before any equivalence is assumed.
- **Penguins-Eggs-Suite currently has only a minimal README describing a control plane.** Its proposed monorepo composition and source-of-truth rules should be tracked separately from companion runtime plugins.
- **Legacy core remains separate.** The penguins-eggs all-features branch is a legacy product generation, not a plugin to vendor into integrations.
- OTA, recovery, package publication, provisioning and bootstrap projects can affect host systems or releases. Their integration requires explicit privilege, trust, signing, rollback, dry-run and operator-consent review as applicable.

## Boundaries

1. Keep each repository and Git history independent.
2. Treat this index as discovery metadata only.
3. Do not create implicit runtime dependencies or auto-install/execute entries.
4. Do not copy whole product applications into integrations.
5. Define versioned contracts and compatibility tests before creating adapters.
6. Preserve the existing 13-project companion registry, including projects absent from this search.
7. Keep secrets out of this catalogue and all telemetry opt-in.
8. Do not write to pieroproietti upstream repositories.

## Machine-readable source and follow-up audit

The complete search snapshot is in [config/profile-repository-search.json](../config/profile-repository-search.json), validated by [schemas/profile-repository-search.schema.json](../schemas/profile-repository-search.schema.json).

The first-pass, evidence-backed source review for the 16 new candidates is in [PROFILE-CANDIDATE-SOURCE-REVIEW.md](PROFILE-CANDIDATE-SOURCE-REVIEW.md), with a machine-readable companion at [config/profile-candidate-source-review.json](../config/profile-candidate-source-review.json) and its schema at [schemas/profile-candidate-source-review.schema.json](../schemas/profile-candidate-source-review.schema.json).

The snapshot records default branches, not immutable dependency pins. It is not a commit-pinned dependency manifest; commit pins should only be added after each repository has been inspected and its intended role accepted.
