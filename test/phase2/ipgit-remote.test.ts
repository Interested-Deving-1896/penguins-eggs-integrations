/**
 * Tests for the ipgit IPFS remote.
 */
import { expect } from 'chai'
import fs from 'node:fs'
import path from 'node:path'
import { createMockExec } from '../helpers/mock-exec.js'
import { createTempDir, cleanTempDir, createMockGitDir } from '../helpers/mock-fs.js'
import { IpgitRemote } from '../../plugins/decentralized/ipgit-remote/ipgit-remote.js'

const CID = 'Qm' + 'a'.repeat(44)

describe('IpgitRemote', () => {
  let tempDir: string
  beforeEach(() => { tempDir = createTempDir('ipgit-test-') })
  afterEach(() => { cleanTempDir(tempDir) })

  it('detects the binary or Python package', async () => {
    const binary = createMockExec(new Map([['command -v ipgit', { code: 0, data: '/usr/bin/ipgit' }]]))
    const pip = createMockExec(new Map([
      ['command -v ipgit', { code: 1, data: '' }],
      ['python3 -m pip show ipgit', { code: 0, data: 'Name: ipgit' }],
    ]))
    expect(await new IpgitRemote(binary.exec).isInstalled()).to.equal(true)
    expect(await new IpgitRemote(pip.exec).isInstalled()).to.equal(true)
  })

  it('does not run an unpinned package installation', async () => {
    const mock = createMockExec()
    try {
      await new IpgitRemote(mock.exec).install()
      expect.fail('expected installation to be disabled')
    } catch (error: any) {
      expect(error.message).to.include('disabled')
    }
    expect(mock.calls).to.have.length(0)
  })

  it('validates the server port and checks startup', async () => {
    const mock = createMockExec()
    const remote = new IpgitRemote(mock.exec)
    expect(await remote.startServer(8787)).to.equal('http://localhost:8787')
    expect(mock.wasCalled('ipgit serve --port 8787')).to.equal(true)
    try {
      await remote.startServer(8787.5)
      expect.fail('expected invalid port')
    } catch (error: any) {
      expect(error.message).to.include('Port')
    }
  })

  it('quotes repository paths and validates remote names and URLs', async () => {
    const repo = path.join(tempDir, "repo's folder")
    fs.mkdirSync(repo)
    const mock = createMockExec()
    const remote = new IpgitRemote(mock.exec)
    await remote.addRemote(repo, 'ipfs', 'http://localhost:8787')
    expect(mock.wasCalled("remote add 'ipfs' 'http://localhost:8787'")).to.equal(true)
    try {
      await remote.addRemote(repo, 'bad;touch-pwned', 'http://localhost:8787')
      expect.fail('expected invalid remote name')
    } catch (error: any) {
      expect(error.message).to.include('remote name')
    }
    try {
      await remote.addRemote(repo, 'ipfs', 'file:///etc/passwd')
      expect.fail('expected invalid URL')
    } catch (error: any) {
      expect(error.message).to.include('URL')
    }
  })

  it('requires successful push and a recognizable CID', async () => {
    const mock = createMockExec(new Map([[/git .* push/, { code: 0, data: `To ipfs://${CID}\\n` }]]))
    const cid = await new IpgitRemote(mock.exec).push(tempDir, 'ipfs')
    expect(cid).to.equal(CID)
    const failed = createMockExec(new Map([[/git .* push/, { code: 1, data: '', error: 'rejected' }]]))
    try {
      await new IpgitRemote(failed.exec).push(tempDir)
      expect.fail('expected push to fail')
    } catch (error: any) {
      expect(error.message).to.include('Git push')
    }
  })

  it('validates CIDs and refuses an existing clone destination', async () => {
    const mock = createMockExec()
    const remote = new IpgitRemote(mock.exec)
    try {
      await remote.clone('../../etc/passwd', path.join(tempDir, 'clone'))
      expect.fail('expected invalid CID')
    } catch (error: any) {
      expect(error.message).to.include('CID')
    }
    const existing = path.join(tempDir, 'existing')
    fs.mkdirSync(existing)
    try {
      await remote.clone(CID, existing)
      expect.fail('expected existing destination refusal')
    } catch (error: any) {
      expect(error.message).to.include('already exists')
    }
  })

  it('initializes and publishes a wardrobe only when explicitly requested', async () => {
    const mock = createMockExec(new Map<string | RegExp, any>([
      [/remote get-url/, { code: 1, data: '' }],
      [/push/, { code: 0, data: `To ipfs://${CID}\\n` }],
    ]))
    const cid = await new IpgitRemote(mock.exec).pushWardrobe(tempDir)
    expect(cid).to.equal(CID)
    expect(mock.wasCalled('init')).to.equal(true)
    expect(mock.wasCalled('add -A')).to.equal(true)
    expect(mock.wasCalled('commit')).to.equal(true)
    expect(mock.wasCalled('remote add')).to.equal(true)
  })

  it('does not initialize an existing Git repository', async () => {
    createMockGitDir(tempDir)
    const mock = createMockExec(new Map<string | RegExp, any>([
      [/remote get-url/, { code: 0, data: 'http://localhost:8787' }],
      [/push/, { code: 0, data: `To ipfs://${CID}\\n` }],
    ]))
    await new IpgitRemote(mock.exec).pushWardrobe(tempDir)
    expect(mock.getCommands().filter(c => c.includes(' init'))).to.have.length(0)
  })
})
