/**
 * Optional: run sample-save verification when `sample savefile/` exists locally.
 * Not required for CI or fresh clones — use verify-crypto-pipeline.mjs instead.
 */
import { spawnSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hasLocalSampleSaves } from './sample-fixture-path.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

if (!hasLocalSampleSaves()) {
  console.log('SKIP local sample saves (no sample savefile/ directory)')
  process.exit(0)
}

const scripts = [
  'verify-samples.mjs',
  'verify-data01-data02.mjs',
  '--import',
  './scripts/node-ts-register.mjs',
  '--experimental-strip-types',
  'scripts/verify-all-samples.mjs',
]

// verify-samples + verify-data01-data02
for (const name of ['verify-samples.mjs', 'verify-data01-data02.mjs']) {
  const r = spawnSync('node', [join(root, 'scripts', name)], { stdio: 'inherit', cwd: root })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

const r = spawnSync(
  'node',
  ['--import', './scripts/node-ts-register.mjs', '--experimental-strip-types', 'scripts/verify-all-samples.mjs'],
  { stdio: 'inherit', cwd: root },
)
process.exit(r.status ?? 0)
