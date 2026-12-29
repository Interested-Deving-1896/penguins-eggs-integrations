# BDFS staging plan structural audit

`validateBdfsArtifactStagingPlan` checks an in-memory or persisted dry-run
plan before a host presents it for operator approval. It validates the plan
version, required approval/privilege gates, canonical non-root staging path,
workspace-name policy, operation ordering, copy metadata, destination
containment beneath the staging directory, destination uniqueness, and the
exact fixed BDFS argument vector.

The validator is deliberately structural. It does not inspect the filesystem,
prove that source files still match their digests, establish that a destination
is protected from symlink substitution, authorize an operator, or execute any
step. Those checks remain the responsibility of a separately reviewed host
executor and operator-controlled approval flow.

In particular, a valid result is not an execution permit. The plan still
requires explicit approval and privileged-operation handling; no automatic
copy, directory creation, BDFS invocation, mount, cleanup, demotion, signing,
publication, or deployment is performed by this module.
