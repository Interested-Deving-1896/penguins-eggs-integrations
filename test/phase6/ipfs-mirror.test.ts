import { expect } from 'chai'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

describe('ipfs-mirror safe defaults', () => {
  let tempDir: string
  let binDir: string
  let gitLog: string
  let ipfsLog: string

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ipfs-mirror-test-'))
    binDir = path.join(tempDir, 'bin')
    fs.mkdirSync(binDir)
    gitLog = path.join(tempDir, 'git.log')
    ipfsLog = path.join(tempDir, 'ipfs.log')
  })

  afterEach(() => fs.rmSync(tempDir, { recursive: true, force: true }))

  function executable(name: string, content: string): void {
    const file = path.join(binDir, name)
    fs.writeFileSync(file, content, { mode: 0o755 })
    fs.chmodSync(file, 0o755)
  }

  function run(args: string[]) {
    return spawnSync('bash', [
      path.resolve('plugins/decentralized/ipfs-mirror/ipfs-mirror.sh'),
      ...args,
    ], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: binDir + path.delimiter + (process.env.PATH || ''),
        GIT_LOG: gitLog,
        IPFS_LOG: ipfsLog,
        TMPDIR: tempDir,
      },
    })
  }

  it('does not contact IPFS in the default local-only mode', () => {
    executable('git', '#!/bin/sh\nprintf "%s\\n" "$*" >> "$GIT_LOG"\nmkdir -p "$5"\n')
    executable('ipfs', '#!/bin/sh\necho called >> "$IPFS_LOG"\nexit 99\n')
    const result = run(['https://example.com/repo.git'])
    expect(result.status).to.equal(0, result.stderr)
    expect(result.stdout).to.include('No IPFS daemon contacted')
    expect(fs.readFileSync(gitLog, 'utf8')).to.include('clone --mirror')
    expect(fs.existsSync(ipfsLog)).to.be.false
  })

  it('requires --publish before --pin', () => {
    const result = run(['--pin', 'https://example.com/repo.git'])
    expect(result.status).to.equal(2)
    expect(result.stderr).to.include('--pin requires explicit --publish')
  })

  it('rejects duplicate repository URL arguments, including the default URL', () => {
    const defaultUrl = 'https://github.com/Interested-Deving-1896/penguins-eggs.git'
    const result = run([defaultUrl, defaultUrl])
    expect(result.status).to.equal(2)
    expect(result.stderr).to.include('Only one repository URL')
  })

  it('rejects non-HTTPS repository URLs before cloning', () => {
    executable('git', '#!/bin/sh\necho called >> "$GIT_LOG"\nexit 0\n')
    const result = run(['file:///tmp/repo.git'])
    expect(result.status).to.equal(2)
    expect(result.stderr).to.include('simple HTTPS URL')
    expect(fs.existsSync(gitLog)).to.be.false
  })
})
