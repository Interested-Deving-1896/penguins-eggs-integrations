/**
 * Tests for the System Transparency output plugin.
 */
import { expect } from 'chai'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { createMockExec, type ExecResponse } from '../helpers/mock-exec.js'
import { createTempDir, cleanTempDir, createFile } from '../helpers/mock-fs.js'
import { StOutput } from '../../plugins/build-infra/st-output/st-output.js'

function writeCommandOutput(command: string, contents: string) {
  const output = command.match(/-out '([^']+)'/)?.[1]
  if (output) fs.writeFileSync(output, contents)
}

describe('StOutput', () => {
  let tempDir: string
  beforeEach(() => { tempDir = createTempDir('st-test-') })
  afterEach(() => { cleanTempDir(tempDir) })

  it('detects stmgr availability', async () => {
    const yes = createMockExec(new Map<string | RegExp, ExecResponse>([['command -v stmgr', { code: 0, data: '/usr/bin/stmgr' }]]))
    const no = createMockExec(new Map<string | RegExp, ExecResponse>([['command -v stmgr', { code: 1, data: '' }]]))
    expect(await new StOutput(yes.exec).isAvailable()).to.equal(true)
    expect(await new StOutput(no.exec).isAvailable()).to.equal(false)
  })

  it('computes SHA-256 hashes', () => {
    const file = createFile(tempDir, 'test.bin', 'hello world')
    const st = new StOutput(createMockExec().exec)
    expect(st.hashFile(file)).to.equal(crypto.createHash('sha256').update('hello world').digest('hex'))
  })

  it('generates a descriptor with hashes and safe label', () => {
    const kernel = createFile(tempDir, 'vmlinuz', 'kernel')
    const initramfs = createFile(tempDir, 'initramfs', 'initrd')
    const rootfs = createFile(tempDir, 'rootfs.squashfs', 'rootfs')
    const st = new StOutput(createMockExec().exec)
    const descriptor = st.generateDescriptor('test-distro', kernel, initramfs, rootfs)
    expect(descriptor.version).to.equal(1)
    expect(descriptor.label).to.equal('test-distro')
    expect(descriptor.kernel_hash).to.have.length(64)
    expect(descriptor.initramfs_hash).to.have.length(64)
    expect(descriptor.root_hash).to.have.length(64)
    expect(descriptor.cmdline).to.equal('console=ttyS0')
    expect(descriptor.timestamp).to.be.a('string')
  })

  it('rejects traversal labels and command-line control characters', () => {
    const kernel = createFile(tempDir, 'vmlinuz', 'k')
    const initramfs = createFile(tempDir, 'initramfs', 'i')
    const rootfs = createFile(tempDir, 'rootfs', 'r')
    const st = new StOutput(createMockExec().exec)
    expect(() => st.generateDescriptor('../escape', kernel, initramfs, rootfs)).to.throw('Label')
    expect(() => st.generateDescriptor('safe', kernel, initramfs, rootfs, 'quiet\n; touch /tmp/pwned')).to.throw('control')
  })

  it('creates keys with restrictive permissions and checks command results', async () => {
    const mock = createMockExec(new Map<string | RegExp, ExecResponse>([
      [/openssl genpkey/, (cmd: string) => { writeCommandOutput(cmd, 'private'); return { code: 0, data: '' } }],
      [/openssl pkey -in/, (cmd: string) => { writeCommandOutput(cmd, 'public'); return { code: 0, data: '' } }],
    ]))
    const keys = await new StOutput(mock.exec).generateKey(tempDir)
    expect(fs.statSync(keys.privateKey).mode & 0o777).to.equal(0o600)
    expect(fs.statSync(keys.publicKey).mode & 0o777).to.equal(0o644)
  })

  it('rejects key generation when OpenSSL fails', async () => {
    const mock = createMockExec(new Map<string | RegExp, ExecResponse>([[/openssl genpkey/, { code: 1, data: '', error: 'failed' }]]))
    try {
      await new StOutput(mock.exec).generateKey(tempDir)
      expect.fail('expected key generation to fail')
    } catch (error: any) {
      expect(error.message).to.include('Private-key generation failed')
    }
  })

  it('quotes signing paths and requires a generated signature', async () => {
    const descriptorPath = createFile(tempDir, 'descriptor with spaces.json', '{}')
    const keyPath = createFile(tempDir, 'private key.pem', 'key')
    const mock = createMockExec(new Map<string | RegExp, ExecResponse>([
      ['command -v stmgr', { code: 0, data: '/usr/bin/stmgr' }],
      [/stmgr sign/, (cmd: string) => { writeCommandOutput(cmd, 'signature'); return { code: 0, data: '' } }],
    ]))
    const signature = await new StOutput(mock.exec).sign(descriptorPath, keyPath)
    expect(fs.existsSync(signature)).to.equal(true)
    expect(mock.wasCalled(/-key '.*private key\.pem'/)).to.equal(true)
  })

  it('fails closed when signing command fails', async () => {
    const descriptorPath = createFile(tempDir, 'descriptor.json', '{}')
    const keyPath = createFile(tempDir, 'key.pem', 'key')
    const mock = createMockExec(new Map<string | RegExp, ExecResponse>([
      ['command -v stmgr', { code: 0, data: '/usr/bin/stmgr' }],
      [/stmgr sign/, { code: 1, data: '', error: 'signing denied' }],
    ]))
    try {
      await new StOutput(mock.exec).sign(descriptorPath, keyPath)
      expect.fail('expected signing to fail')
    } catch (error: any) {
      expect(error.message).to.include('System Transparency signing failed')
    }
  })
})
