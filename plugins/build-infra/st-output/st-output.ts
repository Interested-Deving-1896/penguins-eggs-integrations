/**
 * System Transparency compatible boot artifact preparation.
 *
 * This adapter only prepares local artifacts. It does not configure stboot,
 * publish artifacts, mount target filesystems persistently, or manage keys.
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'

type ExecFn = (cmd: string, opts?: { capture?: boolean; echo?: boolean }) => Promise<{ code: number; data: string; error?: string }>

export interface StDescriptor {
  version: number
  label: string
  kernel: string
  initramfs: string
  root: string
  kernel_hash: string
  initramfs_hash: string
  root_hash: string
  cmdline: string
  timestamp: string
}

export interface StSignResult {
  descriptorPath: string
  signaturePath: string
  bundlePath: string
  descriptor: StDescriptor
}

/** Quote one argument for a POSIX shell command. */
export function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'"
}

function isWithin(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate)
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))
}

export class StOutput {
  private exec: ExecFn
  private verbose: boolean

  constructor(exec: ExecFn, verbose = false) {
    this.exec = exec
    this.verbose = verbose
  }

  private async checked(command: string, operation: string): Promise<{ code: number; data: string; error?: string }> {
    const result = await this.exec(command, { capture: true, echo: this.verbose })
    if (result.code !== 0) {
      throw new Error(`${operation} failed (exit ${result.code}): ${result.error || result.data || 'no diagnostic'}`)
    }
    return result
  }

  private ensureNewFile(filePath: string): void {
    if (fs.existsSync(filePath)) throw new Error(`Refusing to overwrite existing output: ${filePath}`)
  }

  async isAvailable(): Promise<boolean> {
    const result = await this.exec('command -v stmgr', { capture: true })
    return result.code === 0
  }

  async extractFromIso(isoPath: string, outputDir: string): Promise<{ kernel: string; initramfs: string; rootfs: string }> {
    const iso = fs.realpathSync(isoPath)
    if (!fs.statSync(iso).isFile()) throw new Error('ISO path must be a regular file')

    fs.mkdirSync(outputDir, { recursive: true, mode: 0o700 })
    const outputRoot = fs.realpathSync(outputDir)
    const mountDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eggs-st-iso-'))
    let mounted = false

    try {
      await this.checked(`mount -o loop,ro ${shellQuote(iso)} ${shellQuote(mountDir)}`, 'ISO mount')
      mounted = true

      const liveDir = path.join(mountDir, 'live')
      const findFirst = async (pattern: string): Promise<string> => {
        const result = await this.checked(
          `find ${shellQuote(liveDir)} -type f ${pattern} -print -quit`,
          'ISO component discovery'
        )
        const candidate = result.data.trim()
        if (!candidate) throw new Error(`Required ISO component not found: ${pattern}`)
        const resolved = fs.realpathSync(candidate)
        if (!isWithin(mountDir, resolved) || !fs.statSync(resolved).isFile()) {
          throw new Error('Discovered ISO component resolves outside the mounted image')
        }
        return resolved
      }

      const kernelSrc = await findFirst("\\( -name 'vmlinuz*' -o -name 'vmlinux*' \\)")
      const initrdSrc = await findFirst("\\( -name 'initrd*' -o -name 'initramfs*' \\)")
      const rootfsSrc = await findFirst("-name 'filesystem.squashfs'")

      const kernel = path.join(outputRoot, 'vmlinuz')
      const initramfs = path.join(outputRoot, 'initramfs')
      const rootfs = path.join(outputRoot, 'rootfs.squashfs')
      for (const destination of [kernel, initramfs, rootfs]) this.ensureNewFile(destination)

      fs.copyFileSync(kernelSrc, kernel, fs.constants.COPYFILE_EXCL)
      fs.copyFileSync(initrdSrc, initramfs, fs.constants.COPYFILE_EXCL)
      fs.copyFileSync(rootfsSrc, rootfs, fs.constants.COPYFILE_EXCL)
      return { kernel, initramfs, rootfs }
    } finally {
      if (mounted) {
        const unmount = await this.exec(`umount ${shellQuote(mountDir)}`, { capture: true })
        if (unmount.code !== 0) {
          // Do not delete a mountpoint whose unmount failed.
          throw new Error(`ISO unmount failed: ${unmount.error || unmount.data || unmount.code}`)
        }
      }
      fs.rmSync(mountDir, { recursive: true, force: true })
    }
  }

  hashFile(filePath: string): string {
    return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')
  }

  generateDescriptor(label: string, kernel: string, initramfs: string, rootfs: string, cmdline = 'console=ttyS0'): StDescriptor {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(label)) throw new Error('Label must be 1-64 safe filename characters')
    for (const file of [kernel, initramfs, rootfs]) {
      if (!fs.statSync(file).isFile()) throw new Error(`Artifact is not a regular file: ${file}`)
    }
    if (/[\\r\\n\\0]/.test(cmdline)) throw new Error('Kernel command line contains control characters')
    return {
      version: 1, label, kernel: path.basename(kernel), initramfs: path.basename(initramfs),
      root: path.basename(rootfs), kernel_hash: this.hashFile(kernel),
      initramfs_hash: this.hashFile(initramfs), root_hash: this.hashFile(rootfs),
      cmdline, timestamp: new Date().toISOString(),
    }
  }

  async sign(descriptorPath: string, keyPath: string): Promise<string> {
    const descriptor = fs.realpathSync(descriptorPath)
    const key = fs.realpathSync(keyPath)
    if (!fs.statSync(descriptor).isFile() || !fs.statSync(key).isFile()) throw new Error('Descriptor and signing key must be regular files')
    const signaturePath = `${descriptor}.sig`
    this.ensureNewFile(signaturePath)

    if (await this.isAvailable()) {
      await this.checked(`stmgr sign -key ${shellQuote(key)} -descriptor ${shellQuote(descriptor)} -out ${shellQuote(signaturePath)}`, 'System Transparency signing')
    } else {
      await this.checked(`openssl pkeyutl -sign -inkey ${shellQuote(key)} -in ${shellQuote(descriptor)} -out ${shellQuote(signaturePath)}`, 'OpenSSL signing')
    }
    if (!fs.existsSync(signaturePath) || !fs.statSync(signaturePath).isFile()) throw new Error('Signer reported success but did not create a signature')
    return signaturePath
  }

  async generateKey(outputDir: string): Promise<{ privateKey: string; publicKey: string }> {
    fs.mkdirSync(outputDir, { recursive: true, mode: 0o700 })
    const dir = fs.realpathSync(outputDir)
    fs.chmodSync(dir, 0o700)
    const privateKey = path.join(dir, 'signing-key.pem')
    const publicKey = path.join(dir, 'signing-key.pub')
    this.ensureNewFile(privateKey)
    this.ensureNewFile(publicKey)

    await this.checked(`umask 077 && openssl genpkey -algorithm Ed25519 -out ${shellQuote(privateKey)}`, 'Private-key generation')
    fs.chmodSync(privateKey, 0o600)
    try {
      await this.checked(`openssl pkey -in ${shellQuote(privateKey)} -pubout -out ${shellQuote(publicKey)}`, 'Public-key derivation')
      fs.chmodSync(publicKey, 0o644)
    } catch (error) {
      // Do not leave a partially generated private key that looks usable.
      fs.rmSync(privateKey, { force: true })
      fs.rmSync(publicKey, { force: true })
      throw error
    }
    return { privateKey, publicKey }
  }

  async createPackage(isoPath: string, outputDir: string, label: string, keyPath?: string): Promise<StSignResult> {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(label)) throw new Error('Label must be 1-64 safe filename characters')
    fs.mkdirSync(outputDir, { recursive: true, mode: 0o700 })
    const outputRoot = fs.realpathSync(outputDir)
    const { kernel, initramfs, rootfs } = await this.extractFromIso(isoPath, outputRoot)
    const descriptor = this.generateDescriptor(label, kernel, initramfs, rootfs)
    const descriptorPath = path.join(outputRoot, 'descriptor.json')
    this.ensureNewFile(descriptorPath)
    fs.writeFileSync(descriptorPath, JSON.stringify(descriptor, null, 2), { flag: 'wx', mode: 0o644 })

    let signaturePath = ''
    if (keyPath) signaturePath = await this.sign(descriptorPath, keyPath)

    const bundlePath = path.join(outputRoot, `${label}.stboot`)
    this.ensureNewFile(bundlePath)
    const files = [path.basename(kernel), path.basename(initramfs), path.basename(rootfs), 'descriptor.json']
    if (signaturePath) files.push('descriptor.json.sig')
    await this.checked(`tar -cf ${shellQuote(bundlePath)} -C ${shellQuote(outputRoot)} ${files.map(shellQuote).join(' ')}`, 'ST bundle creation')
    if (!fs.existsSync(bundlePath) || !fs.statSync(bundlePath).isFile()) throw new Error('tar reported success but did not create the bundle')
    return { descriptorPath, signaturePath, bundlePath, descriptor }
  }
}
