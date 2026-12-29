# Producer-to-BDFS staging plan composition

`buildProducerBdfsStagingPlan` composes two existing guarded stages:

1. `buildProducerArtifactManifest` validates the producer terminal result,
   accepts only explicitly reported artifact paths, and independently verifies
   each file beneath caller-supplied allowed roots.
2. `buildBdfsArtifactStagingPlan` converts that verified manifest into the
   existing deterministic overlay-backend dry-run plan.

The result returns both the verified manifest and the BDFS plan so the host can
inspect the evidence and proposed operations together.

## Execution boundary

This composition reads and hashes source files but does not create the staging
directory, copy files, invoke BDFS, create a workspace, bind-mount, mount
overlayfs, demote, drop, clean up, sign, publish, or deploy. The plan continues
to require explicit operator approval and privileged execution. It does not
turn the dry-run plan into an executor.

The host must still provide canonical, protected allowed roots, a bounded
maximum artifact size, a protected staging root, and a validated workspace
name. Partial producer runs may yield a plan only when they contain explicitly
reported artifacts that pass host verification; deciding whether those
outputs are suitable remains a caller policy.
