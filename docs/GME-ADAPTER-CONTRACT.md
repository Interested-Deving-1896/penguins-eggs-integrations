# GME Adapter Descriptor Contract

## Responsibility boundary
The product host's GME owns generation discovery, migration direction, planning, conflict policy, provenance, dry-run orchestration, execution authorization, rollback strategy and final validation. This package provides declarative adapter metadata and independently testable planning primitives; it is not a second product-level migration orchestrator.

## Two deliberately distinct contracts
- `schemas/gme-adapter.schema.json` (version `1.0.0`) is the rich adapter registration contract: maturity, ownership, licensing, API/schema compatibility, dependencies, transformations and semantic-loss declarations, safety, rollback and evidence.
- `schemas/gme-planner-adapter.schema.json` (version `1`) preserves the compact planner input used by the initial deterministic planning API in `src/gme/index.ts`.

These schemas are intentionally separate rather than pretending the two shapes are interchangeable. A host integration should validate rich registrations, then map reviewed metadata into the planner input through an explicit, tested adapter. No implicit conversion or execution authorization is provided by this package.

## Safety invariants
1. Descriptor discovery and validation are metadata-only; no adapter entrypoint is imported or executed.
2. Execution metadata is not an authorization grant.
3. Side effects, dry-run support, rollback limits and evidence are explicit.
4. Unknown, lossy, unsupported or conditional mappings remain visible; back-porting is not presumed to be lossless.
5. The consuming host owns authorization, isolated execution, conflict resolution, rollback and final acceptance.

## Maturity
The planner and descriptor validator are foundations, not production migration adapters. They do not claim host integration, real transformations, workspace application, rollback execution or end-to-end migration completion.
