/**
 * plugins/decentralized/brig-publish/brig-publisher.ts
 * Publishes eggs ISOs to IPFS via brig (sahib/brig).
 */

import fs from 'node:fs'
import path from 'node:path'

import { IIpfsConfig, loadIpfsConfig } from './ipfs-config.js'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>

export interface BrigPublishResult {
  cid: string
  size: number
  gatewayUrl?: string
}

function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}

export class BrigPublisher {
  private config: IIpfsConfig
  private exec: ExecFn
  private verbose: boolean

  constructor(exec: ExecFn, verbose = false, config: IIpfsConfig = loadIpfsConfig()) {
    this.config = config
    this.exec = exec
    this.verbose = verbose
  }

  private async run(command: string, message: string): Promise<{ code: number; data: string; error?: string }> {
    const result = await this.exec(command, { echo: this.verbose })
    if (result.code !== 0) {
      throw new Error(result.error || message)
    }
    return result
  }

  async isAvailable(): Promise<boolean> {
    const result = await this.exec('brig whoami', { capture: true })
    return result.code === 0
  }

  async isInstalled(): Promise<boolean> {
    const result = await this.exec('command -v brig', { capture: true })
    return result.code === 0
  }

  async init(repoName: string): Promise<void> {
    const whoami = await this.exec('brig whoami', { capture: true })
    if (whoami.code !== 0) {
      await this.run('brig init ' + shellQuote(repoName), 'Brig repository initialization failed')
    }
  }

  /**
   * Publishing is a network/storage write and requires explicit enabled=true.
   * Automatic publication is a separate opt-in and is not performed here.
   */
  async publish(isoPath: string): Promise<BrigPublishResult> {
    if (!this.config.enabled) {
      throw new Error('IPFS integration is disabled; set enabled: true to authorize explicit publication')
    }
    if (!(await this.isAvailable())) {
      throw new Error('brig daemon not running. Start with: brig daemon launch')
    }

    const resolvedIsoPath = path.resolve(isoPath)
    const stats = fs.statSync(resolvedIsoPath)
    if (!stats.isFile()) {
      throw new Error('ISO path must identify a regular file')
    }

    const filename = path.basename(resolvedIsoPath)
    const brigPath = '/isos/' + filename

    await this.run(
      'brig stage ' + shellQuote(resolvedIsoPath) + ' ' + shellQuote(brigPath),
      'Brig failed to stage the ISO'
    )

    const timestamp = new Date().toISOString()
    await this.run(
      'brig commit ' + shellQuote('eggs: ' + filename + ' ' + timestamp),
      'Brig failed to commit the staged ISO'
    )

    const catResult = await this.exec('brig cat --format json ' + shellQuote(brigPath), { capture: true })
    let cid = ''
    if (catResult.code === 0) {
      try {
        const info = JSON.parse(catResult.data)
        cid = typeof info.content_hash === 'string'
          ? info.content_hash
          : typeof info.hash === 'string' ? info.hash : ''
      } catch {
        // Try the info fallback below.
      }
    }
    if (!cid) {
      const statResult = await this.exec('brig info ' + shellQuote(brigPath), { capture: true })
      if (statResult.code !== 0 || !statResult.data.trim()) {
        throw new Error(statResult.error || 'Brig did not return a content identifier')
      }
      cid = statResult.data.trim()
    }

    if (this.config.brig_remote) {
      await this.run(
        'brig push ' + shellQuote(this.config.brig_remote),
        'Brig failed to push to the configured remote'
      )
    }

    for (const service of this.config.pin_services) {
      await this.pinToService(cid, service)
    }

    const gatewayUrl = this.config.gateway_port
      ? 'http://localhost:' + this.config.gateway_port + '/get/' + encodeURIComponent(brigPath)
      : undefined

    return { cid, size: stats.size, gatewayUrl }
  }

  async get(brigPath: string, destPath: string): Promise<void> {
    if (!(await this.isAvailable())) {
      throw new Error('brig daemon not running')
    }
    const result = await this.exec(
      'brig cat ' + shellQuote(brigPath) + ' > ' + shellQuote(path.resolve(destPath)),
      { echo: this.verbose }
    )
    if (result.code !== 0) {
      throw new Error(result.error || 'Brig failed to retrieve the requested object')
    }
  }

  async list(): Promise<string[]> {
    const result = await this.exec('brig ls /isos/', { capture: true })
    if (result.code !== 0) return []
    return result.data.split('\n').filter(Boolean)
  }

  async startGateway(): Promise<string> {
    const port = this.config.gateway_port
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('Invalid Brig gateway port')
    }
    const result = await this.exec('brig gateway start --port ' + port, { echo: this.verbose })
    if (result.code !== 0) {
      throw new Error(result.error || 'Brig gateway failed to start')
    }
    return 'http://localhost:' + port
  }

  async history(brigPath: string): Promise<string[]> {
    const result = await this.exec('brig history ' + shellQuote(brigPath), { capture: true })
    if (result.code !== 0) return []
    return result.data.split('\n').filter(Boolean)
  }

  private async pinToService(cid: string, service: string): Promise<void> {
    if (!cid) return

    switch (service.toLowerCase()) {
      case 'pinata': {
        const payload = shellQuote(JSON.stringify({ hashToPin: cid }))
        const result = await this.exec(
          'curl -fsSL -X POST https://api.pinata.cloud/pinning/pinByHash ' +
          '-H "pinata_api_key: $PINATA_API_KEY" ' +
          '-H "pinata_secret_api_key: $PINATA_SECRET_KEY" ' +
          "-H 'Content-Type: application/json' " +
          '-d ' + payload,
          { echo: this.verbose }
        )
        if (result.code !== 0) {
          throw new Error(result.error || 'Pinata pin request failed')
        }
        break
      }
      default:
        throw new Error('Unsupported IPFS pin service: ' + service)
    }
  }
}
