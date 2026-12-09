/**
 * Tests for fail-closed IPFS configuration parsing.
 */

import { expect } from 'chai'
import { parseIpfsConfig } from '../../plugins/decentralized/brig-publish/ipfs-config.js'

describe('IPFS Config Logic', () => {
  it('defaults to disabled with automatic publication off', () => {
    const config = parseIpfsConfig('')
    expect(config.enabled).to.equal(false)
    expect(config.auto_publish).to.equal(false)
    expect(config.encrypt).to.equal(true)
    expect(config.backend).to.equal('brig')
    expect(config.gateway_port).to.equal(6001)
  })

  it('accepts explicit valid configuration', () => {
    const config = parseIpfsConfig(`
ipfs:
  enabled: true
  backend: raw-ipfs
  auto_publish: true
  encrypt: false
  brig_remote: production
  pin_services:
    - pinata
  gateway_port: 8080
`)
    expect(config.enabled).to.equal(true)
    expect(config.backend).to.equal('raw-ipfs')
    expect(config.auto_publish).to.equal(true)
    expect(config.encrypt).to.equal(false)
    expect(config.brig_remote).to.equal('production')
    expect(config.pin_services).to.deep.equal(['pinata'])
    expect(config.gateway_port).to.equal(8080)
  })

  it('does not treat truthy strings as authorization', () => {
    const config = parseIpfsConfig(`
ipfs:
  enabled: "true"
  auto_publish: "false"
  encrypt: "false"
  backend: shell
  brig_remote:
    name: production
  pin_services: pinata
  gateway_port: "8080"
`)
    expect(config.enabled).to.equal(false)
    expect(config.auto_publish).to.equal(false)
    expect(config.encrypt).to.equal(true)
    expect(config.backend).to.equal('brig')
    expect(config.brig_remote).to.equal('')
    expect(config.pin_services).to.deep.equal([])
    expect(config.gateway_port).to.equal(6001)
  })

  it('returns safe defaults for malformed YAML', () => {
    const config = parseIpfsConfig('ipfs: [unterminated')
    expect(config.enabled).to.equal(false)
    expect(config.auto_publish).to.equal(false)
  })

  it('rejects invalid ports and control characters in remote names', () => {
    const config = parseIpfsConfig('ipfs:\n  brig_remote: "origin\\n; touch /tmp/pwned"\n  gateway_port: 70000\n')
    expect(config.brig_remote).to.equal('')
    expect(config.gateway_port).to.equal(6001)
  })
})
