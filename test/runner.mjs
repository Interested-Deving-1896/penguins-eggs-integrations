/**
 * Mocha ESM bootstrap.
 *
 * Import TypeScript tests dynamically so Node's ts-node ESM loader handles
 * them directly instead of Mocha's CommonJS require fallback.
 */
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await collect(fullPath))
    else if (entry.isFile() && entry.name.endsWith('.test.ts')) files.push(fullPath)
  }
  return files
}

for (const file of (await collect(root)).sort()) {
  await import(pathToFileURL(file).href)
}
