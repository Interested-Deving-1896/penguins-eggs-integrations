/**
 * Tracks produced ISOs in a git-lfs enabled repository.
 * Local tracking is allowed when enabled; network pushes remain opt-in.
 */
import fs from 'node:fs'
import path from 'node:path'
import { ILfsConfig, loadLfsConfig } from './lfs-config.js'

interface ExecResult { code: number; data: string; error?: string }
type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<ExecResult>

function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}
function assertSuccess(result: ExecResult, operation: string): void {
  if (result.code !== 0) throw new Error(`${operation} failed (exit ${result.code}): ${result.error || result.data}`)
}
function assertRemote(remote: string): void {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(remote) || remote.startsWith('-')) {
    throw new Error('Invalid Git remote name')
  }
}
function assertHttpUrl(value: string): void {
  let url: URL
  try { url = new URL(value) } catch { throw new Error('Invalid LFS server URL') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || /[\r\n\0]/.test(value)) {
    throw new Error('LFS server URL must be an HTTP(S) URL without credentials, query, or fragment')
  }
}

export class LfsTracker {
  private config: ILfsConfig
  private exec: ExecFn
  private verbose: boolean

  constructor(exec: ExecFn, verbose = false) {
    this.config = loadLfsConfig()
    this.exec = exec
    this.verbose = verbose
  }

  async isAvailable(): Promise<boolean> {
    return (await this.exec('command -v git-lfs', { capture: true })).code === 0
  }

  async init(dir: string): Promise<void> {
    const absoluteDir = path.resolve(dir)
    if (!fs.existsSync(absoluteDir) || !fs.statSync(absoluteDir).isDirectory()) {
      throw new Error('LFS repository directory must exist and be a directory')
    }
    if (!fs.existsSync(path.join(absoluteDir, '.git'))) {
      assertSuccess(await this.exec(`git -C ${shellQuote(absoluteDir)} init`, { echo: this.verbose }), 'git init')
    }
    assertSuccess(await this.exec(`git -C ${shellQuote(absoluteDir)} lfs install`, { echo: this.verbose }), 'git lfs install')
    for (const pattern of this.config.track_patterns) {
      if (!pattern.trim() || /[\r\n\0]/.test(pattern)) throw new Error('Invalid LFS tracking pattern')
      assertSuccess(await this.exec(`git -C ${shellQuote(absoluteDir)} lfs track -- ${shellQuote(pattern)}`, { echo: this.verbose }), 'git lfs track')
    }
    assertSuccess(await this.exec(`git -C ${shellQuote(absoluteDir)} add -- .gitattributes`, { echo: this.verbose }), 'stage .gitattributes')
    const status = await this.exec(`git -C ${shellQuote(absoluteDir)} diff --cached --quiet -- .gitattributes`, { capture: true })
    if (status.code === 1) {
      assertSuccess(await this.exec(`git -C ${shellQuote(absoluteDir)} commit --only -m ${shellQuote('lfs: track ' + this.config.track_patterns.join(', '))} -- .gitattributes`, { echo: this.verbose }), 'commit LFS attributes')
    } else if (status.code !== 0) {
      assertSuccess(status, 'inspect staged LFS attributes')
    }
  }

  async track(isoPath: string): Promise<{ cid?: string; committed: boolean; pushed: boolean }> {
    if (!this.config.enabled) return { committed: false, pushed: false }
    if (!(await this.isAvailable())) {
      console.warn('git-lfs not found. Install it: https://git-lfs.com')
      return { committed: false, pushed: false }
    }
    const absolutePath = path.resolve(isoPath)
    let stat: fs.Stats
    try { stat = fs.lstatSync(absolutePath) } catch { throw new Error('ISO file does not exist') }
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('ISO path must be a regular, non-symlink file')
    const dir = path.dirname(absolutePath)
    const filename = path.basename(absolutePath)
    await this.init(dir)
    assertSuccess(await this.exec(`git -C ${shellQuote(dir)} add -- ${shellQuote(filename)}`, { echo: this.verbose }), 'stage ISO')
    const status = await this.exec(`git -C ${shellQuote(dir)} diff --cached --quiet -- ${shellQuote(filename)}`, { capture: true })
    if (status.code === 0) return { committed: false, pushed: false }
    if (status.code !== 1) assertSuccess(status, 'inspect staged ISO')
    const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ')
    assertSuccess(await this.exec(`git -C ${shellQuote(dir)} commit --only -m ${shellQuote(`eggs: ${filename} ${timestamp}`)} -- ${shellQuote(filename)}`, { echo: this.verbose }), 'commit ISO')
    let pushed = false
    if (this.config.auto_push) {
      assertRemote(this.config.remote)
      assertSuccess(await this.exec(`git -C ${shellQuote(dir)} push -- ${shellQuote(this.config.remote)}`, { echo: this.verbose }), 'push LFS commit')
      pushed = true
    }
    return { committed: true, pushed }
  }

  async configureServer(dir: string, serverUrl: string): Promise<void> {
    assertHttpUrl(serverUrl)
    assertSuccess(await this.exec(`git -C ${shellQuote(path.resolve(dir))} config lfs.url ${shellQuote(serverUrl)}`, { echo: this.verbose }), 'configure LFS server')
  }

  async listTracked(dir: string): Promise<string[]> {
    const result = await this.exec(`git -C ${shellQuote(path.resolve(dir))} lfs ls-files --name-only`, { capture: true })
    assertSuccess(result, 'list LFS files')
    return result.data.split('\n').filter(Boolean)
  }
}
