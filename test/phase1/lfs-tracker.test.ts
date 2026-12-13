/**
 * test/phase1/lfs-tracker.test.ts
 * Tests for the git-lfs ISO tracking plugin.
 */

import { expect } from 'chai'
import fs from 'node:fs'
import path from 'node:path'

import { createMockExec, COMMON_RESPONSES } from '../helpers/mock-exec.js'
import { createTempDir, cleanTempDir, createMockIso, createMockGitDir } from '../helpers/mock-fs.js'
import { LfsTracker } from '../../plugins/distribution/lfs-tracker/lfs-tracker.js'
import { ILfsConfig, loadLfsConfig } from '../../plugins/distribution/lfs-tracker/lfs-config.js'

describe('LfsTracker', () => {
  let tempDir: string

  beforeEach(() => {
    tempDir = createTempDir('lfs-test-')
  })

  afterEach(() => {
    cleanTempDir(tempDir)
  })

  describe('isAvailable()', () => {
    it('should return true when git-lfs is installed', async () => {
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      const result = await tracker.isAvailable()
      expect(result).to.be.true
      expect(mock.wasCalled('command -v git-lfs')).to.be.true
    })

    it('should return false when git-lfs is not installed', async () => {
      const mock = createMockExec(COMMON_RESPONSES.gitLfsNotInstalled)
      const tracker = new LfsTracker(mock.exec)

      const result = await tracker.isAvailable()
      expect(result).to.be.false
    })
  })

  describe('init()', () => {
    it('should initialize git repo if .git does not exist', async () => {
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      await tracker.init(tempDir)

      expect(mock.wasCalled('init')).to.be.true
      expect(mock.wasCalled('lfs install')).to.be.true
      expect(mock.wasCalled('lfs track')).to.be.true
    })

    it('should quote shell metacharacters in the working directory', async () => {
      const unsafeDir = `${tempDir}; touch /tmp/lfs-tracker-injection; '`
      fs.mkdirSync(unsafeDir, { recursive: true })
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      await tracker.init(unsafeDir)

      const expectedDir = "'" + unsafeDir.replace(/'/g, "'\\''") + "'"
      expect(mock.getCommands()[0]).to.equal(`git -C ${expectedDir} init`)
    })

    it('should skip git init if .git already exists', async () => {
      createMockGitDir(tempDir)
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      await tracker.init(tempDir)

      // Should not have a bare 'init' call (only lfs install/track)
      const initCalls = mock.getCommands().filter(c => c.includes('init') && !c.includes('lfs'))
      expect(initCalls).to.have.lengthOf(0)
      expect(mock.wasCalled('lfs install')).to.be.true
    })

    it('should track default patterns (*.iso, *.img)', async () => {
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      await tracker.init(tempDir)

      const trackCalls = mock.getCommands().filter(c => c.includes('lfs track'))
      expect(trackCalls.length).to.be.greaterThanOrEqual(2)
      expect(trackCalls.some(c => c.includes('*.iso'))).to.be.true
      expect(trackCalls.some(c => c.includes('*.img'))).to.be.true
    })
  })

  // Publication defaults to opt-in even when local LFS tracking is enabled.
  describe('track()', () => {
    it('should return committed:false when LFS is disabled', async () => {
      // Default config has enabled: false
      const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
      const tracker = new LfsTracker(mock.exec)

      const isoPath = createMockIso(tempDir)
      const result = await tracker.track(isoPath)

      expect(result.committed).to.be.false
      expect(result.pushed).to.be.false
    })

    it('should warn when git-lfs is not installed', async () => {
      const mock = createMockExec(COMMON_RESPONSES.gitLfsNotInstalled)
      // Need to create a tracker with enabled config
      // Since loadLfsConfig reads from /etc, we test the flow
      const tracker = new LfsTracker(mock.exec)

      const isoPath = createMockIso(tempDir)
      const result = await tracker.track(isoPath)

      expect(result.committed).to.be.false
    })
  })

  describe('listTracked()', () => {
    it('should return empty array when no files tracked', async () => {
      const mock = createMockExec(new Map([
        ['lfs ls-files', { code: 0, data: '' }],
      ]))
      const tracker = new LfsTracker(mock.exec)

      const files = await tracker.listTracked(tempDir)
      expect(files).to.deep.equal([])
    })

    it('should return list of tracked files', async () => {
      const mock = createMockExec(new Map([
        ['lfs ls-files', { code: 0, data: 'test.iso\ntest2.img\n' }],
      ]))
      const tracker = new LfsTracker(mock.exec)

      const files = await tracker.listTracked(tempDir)
      expect(files).to.deep.equal(['test.iso', 'test2.img'])
    })

    it('should return empty array on command failure', async () => {
      const mock = createMockExec(new Map([
        ['lfs ls-files', { code: 1, data: '', error: 'not a git repo' }],
      ]))
      const tracker = new LfsTracker(mock.exec)

      try {
        await tracker.listTracked(tempDir)
        expect.fail('Expected list failure to be reported')
      } catch (error: any) {
        expect(error.message).to.include('list LFS files failed')
      }
    })
  })

  describe('configureServer()', () => {
    it('should set lfs.url in git config', async () => {
      const mock = createMockExec()
      const tracker = new LfsTracker(mock.exec)

      const unsafeUrl = "https://lfs.example.com/path'segment"
      await tracker.configureServer(tempDir, unsafeUrl)

      expect(mock.wasCalled('lfs.url')).to.be.true
      const expectedUrl = "'" + unsafeUrl.replace(/'/g, "'\\''") + "'"
      expect(mock.getCommands()[0]).to.equal(`git -C '${tempDir}' config lfs.url ${expectedUrl}`)
    })
  })
})

describe('LfsConfig', () => {
  it('should return defaults when config file does not exist', () => {
    // loadLfsConfig reads from /etc/penguins-eggs.d/lfs.yaml
    // which won't exist in test env — should return defaults
    const config = loadLfsConfig()
    expect(config.enabled).to.be.false
    expect(config.remote).to.equal('origin')
    expect(config.auto_push).to.be.false
    expect(config.track_patterns).to.deep.equal(['*.iso', '*.img'])
  })
})


describe('LfsTracker security guards', () => {
  let tempDir: string
  beforeEach(() => { tempDir = createTempDir('lfs-security-') })
  afterEach(() => { cleanTempDir(tempDir) })

  it('rejects a non-HTTP(S) LFS endpoint before executing a command', async () => {
    const mock = createMockExec()
    const tracker = new LfsTracker(mock.exec)
    try {
      await tracker.configureServer(tempDir, 'file:///tmp/lfs')
      expect.fail('Expected invalid URL rejection')
    } catch (error: any) {
      expect(error.message).to.include('HTTP(S)')
    }
    expect(mock.getCommands()).to.have.lengthOf(0)
  })

  it('fails when a Git operation returns a non-zero exit code', async () => {
    const mock = createMockExec(new Map([
      ['git -C', { code: 7, data: '', error: 'simulated git failure' }],
    ]))
    const tracker = new LfsTracker(mock.exec)
    try {
      await tracker.init(tempDir)
      expect.fail('Expected Git failure')
    } catch (error: any) {
      expect(error.message).to.include('git init failed')
    }
  })

  it('rejects symlinked ISO inputs before running Git', async () => {
    const realIso = createMockIso(tempDir)
    const linkIso = path.join(tempDir, 'linked.iso')
    fs.symlinkSync(realIso, linkIso)
    const mock = createMockExec(COMMON_RESPONSES.gitLfsInstalled)
    const tracker = new LfsTracker(mock.exec)
    ;(tracker as any).config = { enabled: true, remote: 'origin', auto_push: false, track_patterns: ['*.iso', '*.img'] }
    try {
      await tracker.track(linkIso)
      expect.fail('Expected symlink rejection')
    } catch (error: any) {
      expect(error.message).to.include('non-symlink')
    }
    expect(mock.getCommands()).to.have.lengthOf(1)
  })
})
