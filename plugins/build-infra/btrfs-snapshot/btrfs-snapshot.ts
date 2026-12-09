/**
 * plugins/build-infra/btrfs-snapshot/btrfs-snapshot.ts
 * Git-like BTRFS snapshot management around eggs produce.
 *
 * Snapshot creation/deletion can require root privileges and is never run
 * automatically by this library. Callers must explicitly authorize it.
 */

import fs from 'node:fs'
import path from 'node:path'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>

export interface Snapshot {
  name: string
  path: string
  timestamp: string
  metadata?: Record<string, string>
}

function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}

function assertSnapshotName(name: string): void {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name === '.' || name === '..') {
    throw new Error('Invalid snapshot name')
  }
}

export class BtrfsSnapshot {
  private exec: ExecFn
  private verbose: boolean
  private snapshotDir: string

  constructor(exec: ExecFn, verbose = false, snapshotDir = '/.eggs-snapshots') {
    this.exec = exec
    this.verbose = verbose
    this.snapshotDir = path.resolve(snapshotDir)
  }

  private resolveSnapshotPath(name: string): string {
    assertSnapshotName(name)
    if (!fs.existsSync(this.snapshotDir)) {
      throw new Error(`Snapshot not found: ${name}`)
    }
    const base = fs.realpathSync(this.snapshotDir)
    const target = path.resolve(base, name)
    if (path.dirname(target) !== base || !fs.existsSync(target)) {
      throw new Error(`Snapshot not found: ${name}`)
    }
    const stat = fs.lstatSync(target)
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error('Snapshot path must be a real directory inside the snapshot directory')
    }
    const realTarget = fs.realpathSync(target)
    if (path.dirname(realTarget) !== base) {
      throw new Error('Snapshot path escapes the snapshot directory')
    }
    return realTarget
  }

  /**
   * Check if the root filesystem is BTRFS.
   */
  async isBtrfs(mountpoint = '/'): Promise<boolean> {
    const result = await this.exec(
      `stat -f -c %T ${shellQuote(mountpoint)}`,
      { capture: true }
    )
    return result.code === 0 && result.data.trim() === 'btrfs'
  }

  /**
   * Check if btrfs tools are available.
   */
  async isAvailable(): Promise<boolean> {
    const result = await this.exec('command -v btrfs', { capture: true })
    return result.code === 0
  }

  /**
   * Create a read-only snapshot of the root subvolume.
   */
  async create(name: string, metadata?: Record<string, string>): Promise<Snapshot> {
    assertSnapshotName(name)
    if (!(await this.isBtrfs())) {
      throw new Error('Root filesystem is not BTRFS. Snapshots require BTRFS.')
    }

    if (!(await this.isAvailable())) {
      throw new Error('btrfs-progs not installed')
    }

    if (!fs.existsSync(this.snapshotDir)) {
      fs.mkdirSync(this.snapshotDir, { recursive: true })
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const snapshotName = `${name}_${timestamp}`
    const snapshotPath = path.join(this.snapshotDir, snapshotName)

    const result = await this.exec(
      `btrfs subvolume snapshot -r / ${shellQuote(snapshotPath)}`,
      { echo: this.verbose }
    )
    if (result.code !== 0) {
      throw new Error(result.error || 'BTRFS snapshot creation failed')
    }

    const metadataPath = `${snapshotPath}.meta.json`
    const snapshotMeta: Snapshot = {
      name: snapshotName,
      path: snapshotPath,
      timestamp: new Date().toISOString(),
      metadata,
    }
    fs.writeFileSync(metadataPath, JSON.stringify(snapshotMeta, null, 2))

    if (this.verbose) {
      console.log(`Snapshot created: ${snapshotPath}`)
    }

    return snapshotMeta
  }

  /**
   * Create pre-produce snapshot.
   */
  async preProduceSnapshot(): Promise<Snapshot> {
    return this.create('pre-produce', {
      stage: 'pre-produce',
      hostname: (await this.exec('hostname', { capture: true })).data.trim(),
    })
  }

  /**
   * Create post-produce snapshot with ISO metadata.
   */
  async postProduceSnapshot(isoFilename: string, isoSize: number): Promise<Snapshot> {
    return this.create('post-produce', {
      stage: 'post-produce',
      iso: isoFilename,
      iso_size: String(isoSize),
    })
  }

  /**
   * List all snapshots.
   */
  async list(): Promise<Snapshot[]> {
    if (!fs.existsSync(this.snapshotDir)) return []

    const entries = fs.readdirSync(this.snapshotDir)
    const snapshots: Snapshot[] = []

    for (const entry of entries) {
      if (entry.endsWith('.meta.json')) continue
      try {
        const snapshotPath = this.resolveSnapshotPath(entry)
        const metaPath = `${snapshotPath}.meta.json`
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as Snapshot
          if (meta.name === entry && meta.path === snapshotPath) {
            snapshots.push(meta)
          } else {
            snapshots.push({ name: entry, path: snapshotPath, timestamp: '' })
          }
        } else {
          snapshots.push({ name: entry, path: snapshotPath, timestamp: '' })
        }
      } catch {
        // Ignore symlinks, malformed names, and entries outside the snapshot root.
      }
    }

    return snapshots.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  }

  /**
   * Create a writable recovery snapshot from a read-only snapshot.
   * This does not switch the active root or perform a rollback.
   */
  async rollback(snapshotName: string): Promise<void> {
    const snapshotPath = this.resolveSnapshotPath(snapshotName)
    const rollbackPath = `${snapshotPath}-rollback`
    const result = await this.exec(
      `btrfs subvolume snapshot ${shellQuote(snapshotPath)} ${shellQuote(rollbackPath)}`,
      { echo: this.verbose }
    )
    if (result.code !== 0) {
      throw new Error(result.error || 'BTRFS rollback snapshot creation failed')
    }

    console.log(`Rollback snapshot created at ${rollbackPath}`)
    console.log('To complete rollback:')
    console.log('  1. Boot from live media')
    console.log('  2. Mount the BTRFS partition')
    console.log('  3. Move current root to a separate backup')
    console.log('  4. Restore the prepared snapshot using your distribution recovery procedure')
    console.log('  5. Verify the restored system before rebooting')
  }

  /**
   * Delete a snapshot. The name must identify a direct child snapshot.
   */
  async delete(snapshotName: string): Promise<void> {
    const snapshotPath = this.resolveSnapshotPath(snapshotName)
    const result = await this.exec(
      `btrfs subvolume delete ${shellQuote(snapshotPath)}`,
      { echo: this.verbose }
    )
    if (result.code !== 0) {
      throw new Error(result.error || 'BTRFS snapshot deletion failed')
    }

    const metaPath = `${snapshotPath}.meta.json`
    if (fs.existsSync(metaPath)) {
      fs.rmSync(metaPath)
    }
  }

  /**
   * Show BTRFS send-stream output between two snapshots.
   */
  async diff(snapshot1: string, snapshot2: string): Promise<string> {
    const path1 = this.resolveSnapshotPath(snapshot1)
    const path2 = this.resolveSnapshotPath(snapshot2)

    const result = await this.exec(
      `btrfs send --no-data -p ${shellQuote(path1)} ${shellQuote(path2)} | btrfs receive --dump`,
      { capture: true }
    )
    if (result.code !== 0) {
      throw new Error(result.error || 'BTRFS snapshot diff failed')
    }
    return result.data
  }
}
