/**
 * test/phase1/lfs-config.test.ts
 * Tests for LFS configuration loading and saving.
 */

import { expect } from 'chai'
import yaml from 'js-yaml'

import { parseLfsConfig } from '../../plugins/distribution/lfs-tracker/lfs-config.js'

describe('LFS Config Logic', () => {
  it('should return safe defaults for empty configuration', () => {
    const defaults = parseLfsConfig('')

    expect(defaults.enabled).to.be.false
    expect(defaults.remote).to.equal('origin')
    expect(defaults.server).to.equal('')
    expect(defaults.auto_push).to.be.false
    expect(defaults.track_patterns).to.deep.equal(['*.iso', '*.img'])
  })

  it('should serialize config to YAML correctly', () => {
    const config = {
      lfs: {
        enabled: true,
        remote: 'myremote',
        server: 'https://lfs.example.com',
        auto_push: false,
        track_patterns: ['*.iso'],
      },
    }

    const content = yaml.dump(config)
    expect(content).to.include('enabled: true')
    expect(content).to.include('remote: myremote')
    expect(content).to.include('server: https://lfs.example.com')
    expect(content).to.include('auto_push: false')
  })

  it('should deserialize valid boolean and string configuration', () => {
    const yamlContent = `
lfs:
  enabled: true
  remote: production
  server: https://lfs.prod.com
  auto_push: true
  track_patterns:
    - "*.iso"
    - "*.img"
    - "*.squashfs"
`
    const parsed = parseLfsConfig(yamlContent)
    expect(parsed.enabled).to.be.true
    expect(parsed.remote).to.equal('production')
    expect(parsed.server).to.equal('https://lfs.prod.com')
    expect(parsed.auto_push).to.be.true
    expect(parsed.track_patterns).to.have.lengthOf(3)
  })

  it('should return safe defaults for malformed YAML', () => {
    const parsed = parseLfsConfig('lfs: [unterminated')
    expect(parsed).to.deep.equal({
      enabled: false,
      remote: 'origin',
      server: '',
      auto_push: false,
      track_patterns: ['*.iso', '*.img'],
    })
  })

  it('should fail closed on truthy strings and invalid field types', () => {
    const parsed = parseLfsConfig(`
lfs:
  enabled: "true"
  auto_push: "false"
  remote:
    name: production
  server: 42
  track_patterns: "*.iso"
`)

    expect(parsed.enabled).to.be.false
    expect(parsed.auto_push).to.be.false
    expect(parsed.remote).to.equal('origin')
    expect(parsed.server).to.equal('')
    expect(parsed.track_patterns).to.deep.equal(['*.iso', '*.img'])
  })

  it('should reject control characters in tracking patterns', () => {
    const parsed = parseLfsConfig('lfs:\n  enabled: true\n  track_patterns:\n    - "*.iso\\n; touch /tmp/pwned"\n')
    expect(parsed.track_patterns).to.deep.equal(['*.iso', '*.img'])
  })

  it('should round-trip valid config through YAML', () => {
    const original = {
      lfs: {
        enabled: true,
        remote: 'origin',
        server: 'https://giftless.example.com',
        auto_push: true,
        track_patterns: ['*.iso', '*.img'],
      },
    }

    const serialized = yaml.dump(original)
    const deserialized = parseLfsConfig(serialized)

    expect(deserialized.enabled).to.equal(original.lfs.enabled)
    expect(deserialized.remote).to.equal(original.lfs.remote)
    expect(deserialized.server).to.equal(original.lfs.server)
    expect(deserialized.auto_push).to.equal(original.lfs.auto_push)
    expect(deserialized.track_patterns).to.deep.equal(original.lfs.track_patterns)
  })

  it('should handle missing lfs key gracefully', () => {
    const parsed = parseLfsConfig('other_key: value')
    expect(parsed).to.deep.equal({
      enabled: false,
      remote: 'origin',
      server: '',
      auto_push: false,
      track_patterns: ['*.iso', '*.img'],
    })
  })
})
