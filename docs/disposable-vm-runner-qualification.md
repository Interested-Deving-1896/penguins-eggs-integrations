# Disposable VM runner qualification contract

Status: **design and fixture contract only**. No VM provider has been selected, provisioned, or qualified by this change.

The BDFS host-executor recovery contract requires disposable, unprivileged fixture testing before any future executor implementation. A container runner is not accepted as a substitute for a VM boundary. This contract defines the minimum evidence needed to make a runner eligible for a separately authorized test phase.

## Admission requirements

A runner can be marked `qualified` only when all evidence is independently collected and reviewed:

- **Isolation:** hardware-virtualized guest boundary; no shared host filesystem, host mounts, privileged containers, or cross-job persistence. Capture pre-job and post-job snapshots or equivalent immutable state evidence.
- **Network:** deny-by-default egress, explicit endpoint allowlist, blocked cloud/provider metadata endpoints, and no forwarded repository, provider, or signing credentials.
- **Resources:** enforce CPU, memory, disk, and wall-clock limits; record observed enforcement, not just requested configuration.
- **Lifecycle:** create a fresh VM per job; destroy it after the job; produce teardown evidence proving the guest and attached ephemeral storage are gone. Export only explicitly allowlisted test artifacts.
- **Identity and image:** record provider identity, immutable image digest, image provenance, and the actual VM boundary. A provider label or container-in-VM claim is insufficient evidence by itself.
- **Execution policy:** unprivileged account by default. BDFS operations, privileged filesystem operations, product builds, signing, publication, deployment, and credential access remain disabled in the qualification phase. Any later capability requires separate scope and approval.

A structurally valid record is not proof that its claims are true. Qualification requires external evidence for image provenance, VM isolation, network enforcement, resource enforcement, and teardown. Missing, stale, contradictory, or unverifiable evidence leaves the status `not-qualified` or revokes qualification.

## Qualification sequence

1. Select a provider and immutable guest image without granting repository or product secrets.
2. Verify the provider's VM isolation model and metadata-service protections.
3. Run harmless canary checks for host filesystem visibility, mount visibility, cross-job persistence, network deny rules, and resource ceilings.
4. Verify artifact export is limited to the allowlist and cannot expose host paths.
5. Terminate the guest and independently verify VM, disks, snapshots, and temporary credentials are destroyed.
6. Store signed or otherwise integrity-protected evidence and have it reviewed before changing status to `qualified`.

The checked-in fixture is deliberately **not qualified** and contains no observed provider evidence. The validator tests the fail-closed shape and unsafe-setting rejection; it does not provision a VM or attest to infrastructure.

## Explicit non-goals

This contract does not configure a self-hosted runner, create cloud resources, install agents, change repository settings, dispatch product builds, run BDFS, mount filesystems, access secrets, or enable privileged execution. It does not authorize production Penguins-Eggs builds, upstream writes, publication, signing, deployment, or mirror propagation.
