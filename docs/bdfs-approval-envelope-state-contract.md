# BDFS approval envelope and execution-state contract

This contract is the next non-executing layer after the structural staging-plan
audit. It binds an operator approval record to one exact plan digest and models
a fail-closed lifecycle without invoking a process or changing the host.

## Approval envelope

A versioned approval record contains:

- a non-empty approval identifier and approving-operator identity;
- the lowercase SHA-256 digest of the exact canonical plan bytes;
- approval and expiry timestamps, with expiry strictly later than approval;
- a non-empty, duplicate-free list of the specific plan operations approved;
- `singleUse: true`.

The host must calculate the digest from a documented canonical serialization,
compare it with the plan being considered, authenticate the approving operator,
enforce expiry against a trusted clock, persist revocation/consumption state
atomically, and reject any operation outside the approved scope. This library
only checks record shape and internal consistency. It does not authenticate
identities, verify signatures, calculate or verify the plan digest, or consult
persistent revocation records.

## Execution state

The pure transition model supports:

`planned → awaiting-approval → approved → executing → succeeded | failed | cancelled`

Cancellation is available before execution; expiry and revocation are terminal
from the approved/awaiting states. Entering `executing` consumes the single-use
approval. Terminal states cannot be reopened or retried through this contract;
a retry requires a new execution identity, fresh plan review, and fresh
approval. Plan digest, execution identity, and approval identity cannot change
during a transition, and timestamps must move forward.

## Safety boundary

These types and validators are structural policy contracts only. They do not
create staging directories, copy files, invoke BDFS, mount filesystems, demote
or drop workspaces, clean up data, sign, publish, deploy, or activate anything.
A valid approval envelope is not proof of authenticated approval and is not an
execution permit. A future host executor requires separate design and review,
including canonical serialization, authenticated approval, atomic one-time
consumption, trusted time, filesystem race/symlink defenses, rollback and
recovery behavior, and explicit authorization for privileged operations.
