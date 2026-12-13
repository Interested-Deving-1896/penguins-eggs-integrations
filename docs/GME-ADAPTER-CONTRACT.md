# GME Adapter Descriptor Contract

## Responsibility boundary

The Generational Migration Engine (GME) in the product host owns generation discovery, migration direction, planning, conflict policy, provenance, dry-run orchestration, execution authorization, rollback strategy, and final validation. This package supplies declarative adapter metadata and independently testable adapter capabilities. It is not a second migration engine.

## Discovery and execution

Discovery is metadata-only. A consumer may parse and validate a descriptor, compare generation/API compatibility, and build a candidate plan without importing or executing adapter code. Adapter execution is never implied by discovery and must be explicitly authorized by the host after review.

## Descriptor

The normative machine-readable schema is schemas/gme-adapter.schema.json. Schema version is pinned to 1.0.0. Descriptors declare stable identity and maturity; source/target generations and supported directions; capability equivalence; API/schema compatibility; dependencies; explicit transformation mappings and semantic-loss classification; side effects, dry-run and rollback support; and test/fixture evidence.

Unknown, lossy, unsupported or conditionally portable mappings must remain visible to the host. Back-porting is not assumed to be the inverse of forward migration.

## Safety invariants

1. Descriptor discovery never executes plugin code.
2. Execution metadata is not an authorization grant.
3. Side effects are declared before an adapter is considered for execution.
4. Dry-run support and rollback/compensation limitations are explicit.
5. Missing evidence or compatibility declarations are validation failures.
6. The host remains responsible for authorization, isolated execution, conflict resolution and final acceptance.

## Current maturity

This is the initial contract and dependency-free validator. It does not claim that any production adapter, migration mapping, back-port or host integration is complete. Pilot adapters require separate fixtures and end-to-end evidence.
