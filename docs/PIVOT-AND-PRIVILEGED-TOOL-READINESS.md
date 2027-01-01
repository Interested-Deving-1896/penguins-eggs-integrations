# Penguins-pivot adapter readiness and privileged-tool review

**Review type:** read-only source inspection; no candidate code executed  
**Reviewed:** 2026-12-04  
**Scope:** `penguins-pivot`, `penguins-eggs-stage3`, and `penguins-recovery`  
**Disposition:** retain as independent projects; do not activate or invoke them from Penguins-eggs yet.

This review extends the candidate inventory in [PR #28](https://github.com/Interested-Deving-1896/penguins-eggs-integrations/pull/28). It is an implementation-readiness assessment, not an authorization to run privileged operations.

## 1. penguins-pivot: promising adapter, not execution-ready

Inspected on the repository's `main` branch:

- `penguins-eggs/integration.sh` (blob SHA: `79da9c8314ad51780b3d50891cb461eb77522c3c`)
- `pivot.sh`
- `lib/log.sh`
- `lib/manifest.sh`
- `extractors/debian.sh`
- `README.md`

The integration script defines a useful initial boundary: it accepts `EGGS_WORK_DIR`, `EGGS_ISO_DISTRO`, `EGGS_TARGET_DISTRO`, `EGGS_TARGET_ARCH`, and `EGGS_FEATURES`; extracts a manifest; augments it with eggs metadata; invokes the pivot converter; and optionally wires eggs back into the target rootfs.

The converter advertises support for Debian, Ubuntu, Devuan, Arch, Fedora, Alpine, Void, openSUSE and Gentoo, plus multiple architectures. It already has a `--dry-run` option, but the integration wrapper does not expose or pass it through.

### Blocking findings

1. **Untrusted extractor path selection.** The wrapper interpolates `EGGS_ISO_DISTRO` into `extractors/${EGGS_ISO_DISTRO}.sh` and executes that path without first applying an explicit distro allowlist. The converter separately validates target distro names, but that does not protect the wrapper's extractor selection.
2. **Remote root execution.** For Debian-family targets, `wire_eggs_into_target` runs `curl -fsSL https://penguins-eggs.net/install | bash` inside the target chroot. This is remote code execution as root in the target environment, with no immutable installer digest, signature verification, or explicit approval boundary in this wrapper.
3. **Package and system mutation.** The wrapper invokes package managers, `eggs dad --default`, and potentially `eggs calamares --install` inside the target chroot. These are state-changing operations, not metadata-only integration.
4. **Dry-run is not a complete safety boundary.** Although `pivot.sh` supports `--dry-run`, the wrapper does not pass it. In addition, the inspected converter calls `setup_qemu_for_arch` before the install phase's dry-run guard. That helper must be audited and the dry-run semantics corrected before it can be relied on as side-effect-free.
5. **Manifest serialization is fragile.** `lib/manifest.sh` uses a minimal regex/string-replacement implementation. Values are inserted into quoted TOML fields without escaping quotes, backslashes, or newlines; section handling and duplicate-key behavior are not robust enough to treat arbitrary environment-derived values as safe structured data.
6. **Feature and environment contract is underspecified.** The wrapper accepts a space-separated feature string and writes it into the manifest, but there is no versioned, validated schema tying feature names to supported behavior or to a particular eggs generation.
7. **Failure handling is inconsistent.** Several target installation/configuration commands intentionally use `|| true` or log-and-continue. A successful wrapper exit therefore does not necessarily mean eggs was installed or configured in the converted rootfs.

### Required remediation before an executable adapter

- Add a strict allowlist for source and target distro identifiers and supported architectures before constructing paths or invoking helpers.
- Define a versioned, machine-readable request/response contract; reject unknown fields, features, and schema versions.
- Replace ad-hoc TOML editing with a real parser/serializer or a constrained typed manifest writer with escaping and validation.
- Separate conversion from eggs installation/configuration. The default adapter path must not fetch or execute remote installer content.
- Require pinned, verified installer/package inputs and explicit operator approval for any target-rootfs package installation or configuration.
- Implement a genuinely side-effect-free dry-run covering QEMU setup, mounts, chroot operations, filesystem writes, package managers, and cleanup.
- Use a caller-provided, isolated work directory; validate its canonical path and refuse unsafe locations or symlink layouts.
- Return structured phase results and non-zero status for required phase failures; distinguish optional post-install failures explicitly.
- Add unit/contract tests with temporary rootfs fixtures and stubbed commands. Tests must prove no host mutation, no network access, and no privileged command execution in dry-run mode.
- Pin the reviewed upstream commit and record provenance before any future adapter implementation is accepted.

**Current recommendation:** catalogue as a *candidate adapter only*. Do not add it to runtime activation, invoke it from `eggs produce`, or run its conversion path in CI.

## 2. penguins-eggs-stage3: isolated build-pipeline candidate

Inspected on `main`:

- `build-naked.sh` (blob SHA: `52ea15b14a28f86ee65bbd8873e34dd1ed08f6ae`)
- `build.sh`
- `eggs/install-eggs.sh`
- `README.md` and `LICENSE`

The documented flow builds a stage3 root filesystem, installs eggs into it, and optionally produces a naked ISO. The entry point requires root. The underlying build script removes and recreates its rootfs directory, performs bootstrap/package operations, mounts pseudo-filesystems, writes resolver configuration, cleans up, and packages a tarball.

The eggs installation helper performs chroot package-manager operations. Its default source settings use `EGGS_VERSION=latest` and `EGGS_BRANCH=all-features`; the Debian-family Node.js setup path executes a remote NodeSource setup script through `curl | bash` inside the chroot.

### Required controls

- Run only in a disposable, isolated builder/VM with no host secrets and no host filesystem mounts beyond explicitly allowlisted build inputs.
- Pin distro release, architecture, bootstrap repositories, eggs commit/release, Node.js source and all downloaded artifacts; verify checksums/signatures.
- Replace mutable `latest` defaults with an explicit immutable version/commit for reproducible builds.
- Validate and canonicalize output/rootfs paths; refuse symlink or path layouts that could redirect cleanup.
- Make network access, package installation, pseudo-mounts, and cleanup explicit build phases with auditable logs.
- Add build tests using disposable fixtures; do not run the root-required builder in ordinary pull-request CI.
- Treat produced tarballs/ISOs as untrusted until provenance, contents, signatures and reproducibility checks pass.

**Current recommendation:** separate build-engine candidate, not a runtime plugin. No build was run.

## 3. penguins-recovery: independent recovery product

Inspected the `README.md`, `Makefile`, and `LICENSE`. The Makefile exposes multiple builders and recovery actions. Examples include root-required Debian/Arch image builds, privileged ISO adaptation, Btrfs rescue commands, and an `embiggen` target that invokes a disk-expansion script with a caller-supplied device.

The project is valuable as a possible recovery-image producer/consumer, but it must remain independent from normal image production until its interfaces and destructive-operation controls are verified.

### Required controls

- Keep image building and live-disk recovery as distinct capabilities and permission domains.
- No automatic invocation of Btrfs rollback, partition resizing, bootloader installation, or device-writing actions from eggs workflows.
- Require explicit device allowlists, canonical device resolution, a displayed operation plan, and a second confirmation for destructive disk operations.
- Provide a read-only inspection/check mode and tests that prove it does not write to block devices.
- Verify secure-boot key custody, signing flow, artifact provenance, rollback/recovery behavior, and builder isolation.
- Define a narrow artifact contract for consuming a recovery ISO; do not import the recovery application or GUI into integrations.
- Pin source commits and validate license/provenance before any source reuse.

**Current recommendation:** independent recovery product with a possible future artifact adapter. No disk, bootloader, or recovery operation was run.

## 4. Proposed adapter boundary

If the blockers are resolved, the first integration should be a thin, opt-in adapter that exchanges validated manifests and artifact references. It should not own the conversion engine, build engine, recovery GUI, package repository, or privileged host operations.

Minimum lifecycle:

1. **Discover:** report adapter identity, version, supported schema versions, distros, architectures, and capabilities without changing the host.
2. **Plan:** validate a request and emit a deterministic plan plus all required inputs.
3. **Approve:** require explicit operator authorization for each privileged or network-enabled phase.
4. **Execute:** run only in an isolated target environment with pinned inputs and bounded paths.
5. **Verify:** validate outputs, checksums, provenance, and phase results.
6. **Report:** emit machine-readable results and retain an audit trail.

Default policy must remain `activation: none`; discovery and catalogue registration do not imply installation, execution, or runtime dependency.

## 5. Validation and limitations

- Source files were fetched from the stated default branches and reviewed as text.
- No candidate script, build, workflow, package installation, chroot, mount, disk operation, or deployment was executed.
- No full repository audit, dependency audit, commit-pinned provenance review, or end-to-end integration test was performed.
- Findings describe the inspected files and may need revalidation against newer commits.
- This document does not modify any candidate repository and does not authorize upstream writes.
