/**
 * Share and import wardrobe configurations via Opengist.
 * Tokens and JSON payloads are shell-quoted before passing to the shell executor.
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>
export interface GistConfig { serverUrl: string; token?: string }
export interface SharedCostume { url: string; title: string; files: string[] }

function quote(value: string): string { return "'" + value.replace(/'/g, "'\\''") + "'" }
function validatedServer(value: string): string {
  let url: URL
  try { url = new URL(value) } catch { throw new Error('Invalid Opengist server URL') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || /[\r\n\0]/.test(value)) throw new Error('Opengist server must be a credential-free HTTP(S) URL')
  return url.toString().replace(/\/$/, '')
}
function validateHttpUrl(value: string): void {
  let url: URL
  try { url = new URL(value) } catch { throw new Error('Invalid gist URL') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[\r\n\0]/.test(value)) {
    throw new Error('Gist URL must be HTTP(S) without embedded credentials')
  }
}

export class OpengistSharing {
  private exec: ExecFn
  private verbose: boolean
  private config: GistConfig
  private serverUrl: string

  constructor(exec: ExecFn, config: GistConfig, verbose = false) {
    this.exec = exec
    this.config = config
    this.serverUrl = validatedServer(config.serverUrl)
    if (config.token && /[\r\n\0]/.test(config.token)) throw new Error('Invalid Opengist token')
    this.verbose = verbose
  }

  private authHeader(): string {
    return this.config.token ? `-H ${quote('Authorization: Bearer ' + this.config.token)}` : ''
  }
  private async request(command: string): Promise<string> {
    const result = await this.exec(command, { capture: true })
    if (result.code !== 0) throw new Error(`Opengist request failed (exit ${result.code}): ${result.error || 'request error'}`)
    return result.data
  }

  async share(costumeDir: string, title?: string): Promise<SharedCostume> {
    const root = path.resolve(costumeDir)
    if (!fs.existsSync(root) || !fs.lstatSync(root).isDirectory() || fs.lstatSync(root).isSymbolicLink()) {
      throw new Error('Costume path must be an existing directory, not a symlink')
    }
    const costumeName = path.basename(root)
    const gistTitle = title || `eggs-costume: ${costumeName}`
    const files = this.collectFiles(root)
    if (!files.length) throw new Error('No files found in costume directory')
    const gistData: Record<string, string> = {}
    for (const file of files) {
      const relativePath = path.relative(root, file).split(path.sep).join('_')
      gistData[relativePath] = fs.readFileSync(file, 'utf8')
    }
    const payload = JSON.stringify({ title: gistTitle, files: Object.fromEntries(Object.entries(gistData).map(([name, content]) => [name, { content }])), visibility: 'unlisted' })
    const response = JSON.parse(await this.request(
      `curl -fsSL -X POST ${quote(this.serverUrl + '/api/v1/gists')} ${this.authHeader()} -H 'Content-Type: application/json' -d ${quote(payload)}`
    ))
    if (!response || typeof response.id !== 'string' && typeof response.id !== 'number') throw new Error('Opengist returned an invalid gist response')
    const url = typeof response.html_url === 'string' ? response.html_url : this.serverUrl + '/' + encodeURIComponent(String(response.id))
    validateHttpUrl(url)
    return { url, title: gistTitle, files: Object.keys(gistData) }
  }

  async import(gistUrl: string, destDir: string): Promise<void> {
    validateHttpUrl(gistUrl)
    const destination = path.resolve(destDir)
    if (fs.existsSync(destination)) throw new Error('Import destination already exists; refusing to overwrite')
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eggs-gist-'))
    const cloneDir = path.join(tmpDir, 'repo')
    try {
      const clone = await this.exec(`git clone -- ${quote(gistUrl)} ${quote(cloneDir)}`, { echo: this.verbose })
      if (clone.code !== 0) throw new Error(`Failed to clone gist: ${clone.error || clone.data}`)
      fs.mkdirSync(destination, { recursive: true })
      const files = fs.readdirSync(cloneDir, { withFileTypes: true }).filter(entry => !entry.name.startsWith('.') && entry.isFile())
      for (const entry of files) {
        const restoredPath = entry.name.replace(/_/g, '/')
        if (!restoredPath || path.isAbsolute(restoredPath) || restoredPath.split('/').some(part => part === '..' || part === '')) {
          throw new Error('Gist contains an unsafe filename')
        }
        const target = path.resolve(destination, restoredPath)
        if (!target.startsWith(destination + path.sep)) throw new Error('Gist filename escapes import destination')
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.copyFileSync(path.join(cloneDir, entry.name), target, fs.constants.COPYFILE_EXCL)
      }
      if (this.verbose) console.log(`Imported ${files.length} files to ${destination}`)
    } catch (error) {
      fs.rmSync(destination, { recursive: true, force: true })
      throw error
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  }

  async list(page = 1, perPage = 20): Promise<Array<{ id: string; title: string; url: string }>> {
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100) {
      throw new Error('Invalid pagination')
    }
    const data = JSON.parse(await this.request(`curl -fsSL ${quote(this.serverUrl + '/api/v1/gists?page=' + page + '&per_page=' + perPage)} ${this.authHeader()}`))
    return this.mapGists(data)
  }

  async search(query: string): Promise<Array<{ id: string; title: string; url: string }>> {
    const url = this.serverUrl + '/api/v1/gists/search?q=' + encodeURIComponent(query)
    const data = JSON.parse(await this.request(`curl -fsSL ${quote(url)} ${this.authHeader()}`))
    return this.mapGists(data)
  }

  private mapGists(gists: any): Array<{ id: string; title: string; url: string }> {
    if (!Array.isArray(gists)) throw new Error('Opengist returned an invalid gist list')
    return gists.map((gist: any) => {
      if (!gist || typeof gist.id !== 'string' && typeof gist.id !== 'number') throw new Error('Invalid gist entry')
      const url = typeof gist.html_url === 'string' ? gist.html_url : this.serverUrl + '/' + encodeURIComponent(String(gist.id))
      validateHttpUrl(url)
      return { id: String(gist.id), title: gist.title || gist.description || 'Untitled', url }
    })
  }

  private collectFiles(dir: string): string[] {
    const files: string[] = []
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue
      const fullPath = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) throw new Error('Symbolic links are not allowed in shared costumes')
      if (entry.isDirectory()) files.push(...this.collectFiles(fullPath))
      else if (entry.isFile()) files.push(fullPath)
    }
    return files
  }
}
