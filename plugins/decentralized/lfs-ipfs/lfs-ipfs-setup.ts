/**
 * plugins/decentralized/lfs-ipfs/lfs-ipfs-setup.ts
 * Configures git-lfs-ipfs as a repository-scoped LFS transfer agent.
 *
 * verify() is deliberately read-only: it checks configuration and daemon
 * availability without committing test files or pushing test objects.
 */

import fs from 'node:fs'
import path from 'node:path'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>

function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}

export class LfsIpfsSetup {
  private exec: ExecFn
  private verbose: boolean

  constructor(exec: ExecFn, verbose = false) {
    this.exec = exec
    this.verbose = verbose
  }

  private async run(command: string, message: string): Promise<void> {
    const result = await this.exec(command, { echo: this.verbose })
    if (result.code !== 0) {
      throw new Error(result.error || message)
    }
  }

  async isInstalled(): Promise<boolean> {
    const result = await this.exec('command -v git-lfs-ipfs', { capture: true })
    return result.code === 0
  }

  async isIpfsRunning(): Promise<boolean> {
    const result = await this.exec('ipfs id', { capture: true })
    return result.code === 0
  }

  /**
   * Configure the custom transfer agent for one repository.
   * This explicitly modifies that repository's local Git configuration.
   */
  async configure(repoDir: string): Promise<void> {
    if (!(await this.isInstalled())) {
      throw new Error(
        'git-lfs-ipfs not found. Install from: https://github.com/sameer/git-lfs-ipfs\n' +
        '  cargo install git-lfs-ipfs'
      )
    }

    if (!(await this.isIpfsRunning())) {
      throw new Error('IPFS daemon not running. Start with: ipfs daemon')
    }

    const resolvedRepoDir = path.resolve(repoDir)
    await this.run(
      'git -C ' + shellQuote(resolvedRepoDir) + ' config lfs.standalonetransferagent ipfs',
      'Failed to configure the Git LFS standalone transfer agent'
    )
    await this.run(
      'git -C ' + shellQuote(resolvedRepoDir) + ' config lfs.customtransfer.ipfs.path git-lfs-ipfs',
      'Failed to configure the git-lfs-ipfs executable'
    )
    await this.run(
      'git -C ' + shellQuote(resolvedRepoDir) + ' config lfs.customtransfer.ipfs.concurrent true',
      'Failed to configure Git LFS transfer concurrency'
    )

    const lfsConfigPath = path.join(resolvedRepoDir, '.lfsconfig')
    if (!fs.existsSync(lfsConfigPath)) {
      fs.writeFileSync(lfsConfigPath, [
        '[lfs]',
        '  standalonetransferagent = ipfs',
        '',
      ].join('\n'), { flag: 'wx' })
    }

    if (this.verbose) {
      console.log('Configured git-lfs-ipfs for ' + resolvedRepoDir)
    }
  }

  /**
   * Configure the current user's global Git settings.
   * This is intentionally a separate explicit operation from configure().
   */
  async configureGlobal(): Promise<void> {
    if (!(await this.isInstalled())) {
      throw new Error('git-lfs-ipfs not found')
    }

    await this.run(
      'git config --global lfs.standalonetransferagent ipfs',
      'Failed to configure the global Git LFS transfer agent'
    )
    await this.run(
      'git config --global lfs.customtransfer.ipfs.path git-lfs-ipfs',
      'Failed to configure the global git-lfs-ipfs executable'
    )
    await this.run(
      'git config --global lfs.customtransfer.ipfs.concurrent true',
      'Failed to configure global Git LFS transfer concurrency'
    )
  }

  /**
   * Remove repository-scoped git-lfs-ipfs configuration.
   */
  async unconfigure(repoDir: string): Promise<void> {
    const resolvedRepoDir = path.resolve(repoDir)
    const commands = [
      'git -C ' + shellQuote(resolvedRepoDir) + ' config --unset lfs.standalonetransferagent',
      'git -C ' + shellQuote(resolvedRepoDir) + ' config --remove-section lfs.customtransfer.ipfs',
    ]
    for (const command of commands) {
      const result = await this.exec(command, { echo: this.verbose })
      // Missing keys/sections are already in the desired unconfigured state.
      if (result.code !== 0 && !/not found|no such section|no such key/i.test(result.error || result.data)) {
        throw new Error(result.error || 'Failed to remove Git LFS IPFS configuration')
      }
    }
  }

  /**
   * Read-only readiness check. Does not create files, commit, push, or mutate
   * the repository. A successful result verifies settings and daemon presence,
   * not an end-to-end transfer to a remote.
   */
  async verify(repoDir: string): Promise<boolean> {
    if (!(await this.isInstalled()) || !(await this.isIpfsRunning())) {
      return false
    }

    const resolvedRepoDir = path.resolve(repoDir)
    const prefix = 'git -C ' + shellQuote(resolvedRepoDir) + ' config --get '
    const checks = await Promise.all([
      this.exec(prefix + 'lfs.standalonetransferagent', { capture: true }),
      this.exec(prefix + 'lfs.customtransfer.ipfs.path', { capture: true }),
      this.exec(prefix + 'lfs.customtransfer.ipfs.concurrent', { capture: true }),
    ])

    return checks[0].code === 0 && checks[0].data.trim() === 'ipfs' &&
      checks[1].code === 0 && checks[1].data.trim() === 'git-lfs-ipfs' &&
      checks[2].code === 0 && checks[2].data.trim() === 'true'
  }
}
