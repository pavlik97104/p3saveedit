import { existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Optional local test saves (gitignored / not shipped). */
export const SAMPLE_SAVE_DIR = join(root, 'sample savefile')

export function hasLocalSampleSaves() {
  if (!existsSync(SAMPLE_SAVE_DIR)) return false
  try {
    return readdirSync(SAMPLE_SAVE_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .some((e) => existsSync(join(SAMPLE_SAVE_DIR, e.name, 'SECURE.BIN')))
  } catch {
    return false
  }
}
