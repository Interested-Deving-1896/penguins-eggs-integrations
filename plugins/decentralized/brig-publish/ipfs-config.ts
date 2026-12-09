/**
 * plugins/decentralized/brig-publish/ipfs-config.ts
 * Configuration for IPFS-based distribution (brig, raw IPFS, etc.)
 */

import fs from 'node:fs'
import yaml from 'js-yaml'

export interface IIpfsConfig {
  enabled: boolean
  backend: 'brig' | 'raw-ipfs' | 'ipgit'
  auto_publish: boolean
  encrypt: boolean
  brig_remote: string
  pin_services: string[]
  gateway_port: number
}

const DEFAULT_CONFIG: IIpfsConfig = {
  enabled: false,
  backend: 'brig',
  // Publishing is a network write and must be separately opted into.
  auto_publish: false,
  encrypt: true,
  brig_remote: '',
  pin_services: [],
  gateway_port: 6001,
}

const CONFIG_PATH = '/etc/penguins-eggs.d/ipfs.yaml'

function defaultIpfsConfig(): IIpfsConfig {
  return { ...DEFAULT_CONFIG, pin_services: [...DEFAULT_CONFIG.pin_services] }
}

/**
 * Parse untrusted YAML using strict types. In particular, string values such
 * as "false" never enable publication, and invalid enum/port values fail safe.
 */
export function parseIpfsConfig(raw: string): IIpfsConfig {
  let parsed: unknown
  try {
    parsed = yaml.load(raw)
  } catch {
    return defaultIpfsConfig()
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaultIpfsConfig()
  }

  const ipfs = (parsed as { ipfs?: unknown }).ipfs
  if (!ipfs || typeof ipfs !== 'object' || Array.isArray(ipfs)) {
    return defaultIpfsConfig()
  }

  const values = ipfs as Record<string, unknown>
  const backend = values.backend === 'raw-ipfs' || values.backend === 'ipgit'
    ? values.backend
    : 'brig'
  const pinServices = Array.isArray(values.pin_services) &&
    values.pin_services.every((item): item is string =>
      typeof item === 'string' && item.trim().length > 0 && !/[\\r\\n\\0]/.test(item)
    )
    ? values.pin_services
    : []

  return {
    enabled: values.enabled === true,
    backend,
    auto_publish: values.auto_publish === true,
    encrypt: values.encrypt !== false,
    brig_remote: typeof values.brig_remote === 'string' && !/[\\r\\n\\0]/.test(values.brig_remote)
      ? values.brig_remote
      : '',
    pin_services: pinServices,
    gateway_port: Number.isInteger(values.gateway_port) &&
      (values.gateway_port as number) >= 1 && (values.gateway_port as number) <= 65535
      ? values.gateway_port as number
      : DEFAULT_CONFIG.gateway_port,
  }
}

export function loadIpfsConfig(): IIpfsConfig {
  if (!fs.existsSync(CONFIG_PATH)) {
    return defaultIpfsConfig()
  }

  return parseIpfsConfig(fs.readFileSync(CONFIG_PATH, 'utf8'))
}

export function saveIpfsConfig(config: IIpfsConfig): void {
  const dir = '/etc/penguins-eggs.d'
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  const content = yaml.dump({ ipfs: config }, { lineWidth: 120 })
  fs.writeFileSync(CONFIG_PATH, content, 'utf8')
}
