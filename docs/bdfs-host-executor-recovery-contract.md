# BDFS host-executor architecture and recovery contract

Status: normative design contract for a future host implementation; **not an executor**.

This document specifies the controls required before a host may apply a verified
producer artifact manifest through a BDFS staging plan. The current integrations
package remains a planner and contract library. Nothing in this document grants
permission to execute BDFS or mutate a host.

## Trust boundaries

The host is the security boundary. It must not treat producer output, a plan,
an approval envelope, a journal record, or a copied file as trusted merely
because it is well-formed.

The host MUST independently:
- validate the producer result and artifact manifest;
- resolve and canonicalize the complete plan and compute its digest using a
  versioned, documented canonical serialization;
- authenticate the approver using a configured identity provider and bind the
  authenticated subject to the approval record;
- validate operation scope, expiry, revocation, and policy using a trusted
  clock and authoritative policy source;
- enforce host-owned root and destination policies without following attacker-
  controlled symlinks;
- record every state transition and externally observable side effect.

A schema-valid approval envelope is not authentication, authorization, or proof
that the plan digest matches. The existing pure state transition helper is not
a durable transaction manager.

## Required execution phases

1. **Prepare** — Re-read and verify the exact plan and manifest; resolve every
   source and destination; reject path aliases, traversal, unexpected mount
   boundaries, special files, symlink escapes, and pre-existing destinations.
   Preparation must not mutate the source artifacts.
2. **Authorize** — Authenticate the operator, verify the plan digest and
   operation scope, check expiry/revocation, and obtain a durable one-time
   approval-consumption reservation. No copy or BDFS command may start before
   this phase commits.
3. **Stage** — Create a private, host-owned staging area with restrictive
   permissions. Copy (never move) each source to a newly-created destination.
   Open source and destination handles safely; use no-follow semantics where
   supported; compare file identity and metadata before/after reading; hash
   bytes while copying; fsync file contents and required directory metadata.
4. **Verify** — Independently re-open staged objects without following links;
   verify type, byte count, digest, containment, and immutable plan mapping.
   Any mismatch fails closed. Do not execute BDFS on a partially verified set.
5. **Apply** — Only after explicit operation-specific authorization, invoke
   BDFS with a fixed executable and argument vector (never a shell string),
   a constrained environment, bounded time/resources, and captured exit/output
   evidence. Revalidate the workspace name at the host boundary even if the
   BDFS implementation also validates it.
6. **Validate** — Query the resulting workspace through supported read-only
   interfaces and compare observed state with the approved expected outcome.
   A successful process exit alone is insufficient.
7. **Finalize** — Persist a terminal result and evidence before considering the
   operation complete. Preserve source artifacts. Cleanup is a separate,
   explicit operation and is not implied by success or failure.

Each phase must be idempotent or have a documented non-repeatable side-effect
boundary. A phase transition must be durably recorded before the next phase
starts.

## Atomic approval consumption

Approval consumption must be a durable compare-and-swap transaction keyed by
approval ID and bound to the exact plan digest, execution ID, operation scope,
authenticated subject, and expiry. The transaction must reject:
- an already-consumed, revoked, expired, or unknown approval;
- a changed plan digest, execution ID, authenticated subject, or scope;
- concurrent attempts to consume the same approval;
- clock uncertainty or unavailable authoritative revocation state.

The store must provide a uniqueness constraint or equivalent serializable
transaction. A process-local boolean, in-memory map, lock local to one worker,
or transition in a returned object is insufficient. A reservation must be
committed before staging or BDFS invocation. If the host crashes after
consumption, the approval remains consumed; recovery must not silently reuse it.
A new attempt requires a new execution ID, fresh plan review, and fresh approval.

## Filesystem race and symlink defenses

- Use a host-owned staging root that is not writable by untrusted principals.
- Walk path components relative to trusted directory handles; reject symlink
  traversal and mount/device changes unless explicitly covered by policy.
- Create destinations exclusively; never overwrite or follow an existing path.
- Do not rely on a prior `realpath`/stat check as protection against a later
  open: revalidate through file descriptors and no-follow/open-at primitives.
- Verify regular-file type, device/inode identity, size, and timestamps around
  reads; detect replacement and mutation during copy.
- Reject hard-link or alias arrangements that defeat source/destination
  separation, according to host policy.
- Keep source files read-only from the executor's perspective and never move,
  truncate, or delete producer outputs.
- Bound artifact count, aggregate bytes, individual bytes, path lengths, and
  copy duration.

If the platform cannot provide the required race-resistant primitives, the
host must refuse execution rather than silently downgrade the guarantee.

## Interrupted-copy recovery

The journal must identify each artifact by immutable manifest entry identity,
source digest, intended destination, and copy state. A restart must:
- inspect only paths beneath the private staging root;
- reject symlinks, unexpected file types, unknown files, and identity drift;
- discard no evidence automatically and never infer completion from existence;
- re-hash any candidate partial or completed destination from the beginning;
- resume only when the copy protocol proves safe continuation, otherwise mark
  the attempt failed and require a fresh execution/approval;
- never re-use a partially staged set for BDFS application.

A destination that exists but has no matching durable journal intent is an
orphan requiring operator investigation. It must not be overwritten or removed
automatically.

## Idempotency and retry policy

Use a unique execution ID and a stable idempotency key derived from the
authenticated request context, exact plan digest, and operation scope. Persist
the key under a uniqueness constraint. Replays with identical inputs return
the recorded status; conflicting reuse is rejected.

Do not retry non-idempotent BDFS operations automatically. A timeout or lost
connection after invocation is an **unknown outcome**, not proof of failure.
Reconcile observed BDFS state before any further action. If the outcome cannot
be established safely, stop and require operator intervention and a new
approval. Terminal executions are immutable.

## Rollback and cleanup boundaries

Rollback is not a generic inverse of BDFS commands. The host must classify each
operation's compensating action, preconditions, data-loss risk, and evidence
requirements before authorization. Never automatically drop, demote, unmount,
delete, overwrite, or clean a workspace as a rollback shortcut.

If apply partially succeeds, preserve the staging data and journal, mark the
outcome as partial/unknown, collect read-only evidence, and stop. A separately
approved recovery plan must define any compensating action. Cleanup requires a
distinct approval scoped to exact paths and objects, plus a fresh containment
and identity check. Failure to clean up must not trigger broader recursive
deletion.

## Audit and failure semantics

Journal events are append-only and include schema version, execution/plan/
approval IDs, plan digest, authenticated subject, policy version, trusted
timestamps, phase, attempt number, artifact identities, observed hashes,
BDFS invocation identity and result, and failure classification. Protect the
journal against untrusted modification and make its integrity verifiable.

Distinguish at least: rejected-before-start, authorization-denied, approval-
consumed, staging-incomplete, verification-failed, apply-not-started,
apply-succeeded, apply-failed, apply-outcome-unknown, validation-failed,
partial-state, recovery-required, cancelled, and completed. Never collapse an
unknown outcome into failed or succeeded.

On any policy, identity, digest, filesystem, journal, or verification uncertainty,
fail closed. Preserve evidence. Do not attempt speculative cleanup.

## Explicitly out of scope

This contract adds no executable host adapter, database, credential handling,
approval UI, BDFS invocation, filesystem copy, mount, workspace create/demote/
drop, cleanup, signing, publication, deployment, or production activation.
Implementation requires a separately reviewed design, dedicated tests on a
disposable unprivileged fixture environment, and explicit authorization for
each privileged operation class.
