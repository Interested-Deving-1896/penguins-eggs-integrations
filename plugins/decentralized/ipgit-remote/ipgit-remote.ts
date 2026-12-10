/**
 * Manages ipgit as a Git remote backed by IPFS.
 * All writes are explicit method calls; no automatic publication is installed.
 */
import fs from 'node:fs'
import path from 'node:path'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>

function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}

const remotePattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/
const cidPattern = /^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,})$/

export class IpgitRemote {
  private exec: ExecFn
  private verbose: boolean

  constructor(exec: ExecFn, verbose = false) {
    this.exec = exec
    this.verbose = verbose
  }

  private repoPath(repoDir: string): string {
    const resolved = path.resolve(repoDir)
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
      throw new Error(`Repository directory not found: ${resolved}`)
    }
    return resolved
  }

  private remoteName(name: string): string {
    if (!remotePattern.test(name)) throw new Error('Invalid Git remote name')
    return name
  }

  private async checked(command: string, operation: string): Promise<{ code: number; data: string; error?: string }> {
    const result = await this.exec(command, { capture: true, echo: this.verbose })
    if (result.code !== 0) throw new Error(`${operation} failed (exit ${result.code}): ${result.error || result.data || 'no diagnostic'}`)
    return result
  }

  private ipgitBaseUrl(value: string): string {
    let parsed: URL
    try { parsed = new URL(value) } catch { throw new Error('Invalid ipgit server URL') }
    if (!['http:', 'https:', 'ipfs:'].includes(parsed.protocol) || parsed.username || parsed.password ||
        /[\\r\\n\\0]/.test(value)) {
      throw new Error('ipgit server URL must use http, https, or ipfs without embedded credentials')
    }
    return value.replace(/\\/+$/, '')
  }

  async isInstalled(): Promise<boolean> {
    const result = await this.exec('command -v ipgit', { capture: true })
    if (result.code === 0) return true
    const pipResult = await this.exec('python3 -m pip show ipgit', { capture: true })
    return pipResult.code === 0
  }

  /** Installation is intentionally not automated: choose and pin a trusted package source. */
  async install(): Promise<void> {
    throw new Error('Automatic ipgit installation is disabled; install a reviewed, pinned package through your system package workflow')
  }

  async startServer(port = 8787): Promise<string> {
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Port must be an integer from 1 to 65535')
    await this.checked(`ipgit serve --port ${port} >/dev/null 2>&1 &`, 'ipgit server start')
    return `http://localhost:${port}`
  }

  async addRemote(repoDir: string, remoteName: string, ipgitUrl: string): Promise<void> {
    const dir = this.repoPath(repoDir)
    const name = this.remoteName(remoteName)
    const url = this.ipgitBaseUrl(ipgitUrl)
    await this.checked(`git -C ${shellQuote(dir)} remote add ${shellQuote(name)} ${shellQuote(url)}`, 'Git remote add')
  }

  async push(repoDir: string, remoteName = 'ipfs'): Promise<string> {
    const dir = this.repoPath(repoDir)
    const name = this.remoteName(remoteName)
    const result = await this.checked(`git -C ${shellQuote(dir)} push ${shellQuote(name)} --all 2>&1`, 'Git push to ipgit')
    const cidMatch = result.data.match(/Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{20,}/)
    if (!cidMatch) throw new Error('ipgit push completed without returning a recognizable IPFS CID')
    return cidMatch[0]
  }

  async clone(cid: string, destDir: string, ipgitUrl = 'http://localhost:8787'): Promise<void> {
    if (!cidPattern.test(cid)) throw new Error('Invalid IPFS CID')
    const url = this.ipgitBaseUrl(ipgitUrl)
    const destination = path.resolve(destDir)
    if (fs.existsSync(destination)) throw new Error(`Destination already exists: ${destination}`)
    await this.checked(`git clone ${shellQuote(`${url}/${cid}`)} ${shellQuote(destination)}`, 'Git clone from ipgit')
  }

  async pushWardrobe(wardrobeDir: string): Promise<string> {
    const dir = this.repoPath(wardrobeDir)
    if (!fs.existsSync(path.join(dir, '.git'))) {
      await this.checked(`git -C ${shellQuote(dir)} init`, 'Git init')
      await this.checked(`git -C ${shellQuote(dir)} add -A`, 'Git stage wardrobe')
      await this.checked(`git -C ${shellQuote(dir)} commit -m ${shellQuote('wardrobe: initial commit')}`, 'Git initial commit')
    }

    const remoteResult = await this.exec(`git -C ${shellQuote(dir)} remote get-url ipfs`, { capture: true })
    if (remoteResult.code !== 0) {
      await this.addRemote(dir, 'ipfs', 'http://localhost:8787')
    }
    return this.push(dir, 'ipfs')
  }
}
