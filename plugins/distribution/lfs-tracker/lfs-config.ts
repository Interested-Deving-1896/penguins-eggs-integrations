/**
 * plugins/distribution/lfs-tracker/lfs-config.ts
 * Configuration interface and loader for git-lfs integration.
 */

import fs from 'node:fs'
import yaml from 'js-yaml'

export interface ILfsConfig {
  enabled: boolean
  remote: string
  server: string
  auto_push: boolean
  track_patterns: string[]
}

const DEFAULT_CONFIG: ILfsConfig = {
  enabled: false,
  remote: 'origin',
  server: '',
  // Publication is a separate opt-in. Enabling local LFS tracking must not
  // silently authorize a network write.
  auto_push: false,
  track_patterns: ['*.iso', '*.img'],
}

const CONFIG_PATH = '/etc/penguins-eggs.d/lfs.yaml'

function defaultLfsConfig(): ILfsConfig {
  return { ...DEFAULT_CONFIG, track_patterns: [...DEFAULT_CONFIG.track_patterns] }
}

/**
 * Parse untrusted YAML values without allowing truthy strings such as
 * "false" to enable tracking or network publication.
 */
export function parseLfsConfig(raw: string): ILfsConfig {
  let parsed: unknown
  try {
    parsed = yaml.load(raw)
  } catch {
    return defaultLfsConfig()
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaultLfsConfig()
  }

  const lfs = (parsed as { lfs?: unknown }).lfs
  if (!lfs || typeof lfs !== 'object' || Array.isArray(lfs)) {
    return defaultLfsConfig()
  }

  const values = lfs as Record<string, unknown>
  const patterns = values.track_patterns
  const trackPatterns = Array.isArray(patterns) &&
    patterns.every((item): item is string =>
      typeof item === 'string' && item.trim().length > 0 && !/[\r\n\0]/.test(item)
    )
    ? patterns
    : [...DEFAULT_CONFIG.track_patterns]

  return {
    enabled: values.enabled === true,
    remote: typeof values.remote === 'string' && values.remote.trim().length > 0
      ? values.remote
      : DEFAULT_CONFIG.remote,
    server: typeof values.server === 'string' ? values.server : DEFAULT_CONFIG.server,
    auto_push: values.auto_push === true,
    track_patterns: trackPatterns,
  }
}

export function loadLfsConfig(): ILfsConfig {
  if (!fs.existsSync(CONFIG_PATH)) {
    return defaultLfsConfig()
  }

  return parseLfsConfig(fs.readFileSync(CONFIG_PATH, 'utf8'))
}

export function saveLfsConfig(config: ILfsConfig): void {
  const dir = '/etc/penguins-eggs.d'
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  const content = yaml.dump({ lfs: config }, { lineWidth: 120 })
  fs.writeFileSync(CONFIG_PATH, content, 'utf8')
}
