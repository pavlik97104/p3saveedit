/**
 * Build libP3Hash to WebAssembly for the browser editor (Windows + cross-platform).
 * Requires Emscripten: https://emscripten.org/docs/getting_started/downloads.html
 *
 * Set EMSDK env var to your emsdk root, e.g. C:\Users\Admin\emsdk
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public')
mkdirSync(outDir, { recursive: true })

const emsdk =
  process.env.EMSDK ??
  process.env.EMSCRIPTEN ??
  (process.platform === 'win32' ? join(process.env.USERPROFILE ?? '', 'emsdk') : join(process.env.HOME ?? '', 'emsdk'))

function runEmcc() {
  const sources = [
    join(root, 'p3hashlib/wasm/export.cpp'),
    join(root, 'p3hashlib/libP3Hash.cpp'),
  ]
  const args = [
    ...sources,
    `-I${join(root, 'p3hashlib')}`,
    '-O2',
    '-s',
    'EXPORTED_FUNCTIONS=[_p3hash_decrypt_buffer,_p3hash_encrypt_buffer,_malloc,_free]',
    '-s',
    'EXPORTED_RUNTIME_METHODS=[cwrap,getValue,setValue,HEAPU8]',
    '-s',
    'ALLOW_MEMORY_GROWTH=1',
    '-s',
    'MODULARIZE=1',
    '-s',
    'EXPORT_ES6=1',
    '-s',
    'EXPORT_NAME=createP3HashModule',
    '-o',
    join(outDir, 'p3hash.js'),
  ]

  if (process.platform === 'win32') {
    const envBat = join(emsdk, 'emsdk_env.bat')
    if (!existsSync(envBat)) {
      console.error(`Emscripten not found at ${emsdk}. Set EMSDK to your emsdk folder.`)
      process.exit(1)
    }
    const batPath = join(tmpdir(), 'p3saveedit-build-p3hash.bat')
    const lines = [`@call "${envBat}"`, `emcc ${args.map((a) => `"${a}"`).join(' ')}`]
    writeFileSync(batPath, lines.join('\r\n'), 'utf8')
    try {
      const result = spawnSync('cmd.exe', ['/c', batPath], { stdio: 'inherit', cwd: root })
      return result.status ?? 1
    } finally {
      try {
        unlinkSync(batPath)
      } catch {
        /* ignore */
      }
    }
  }

  const envSh = join(emsdk, 'emsdk_env.sh')
  if (!existsSync(envSh)) {
    console.error(`Emscripten not found at ${emsdk}. Set EMSDK to your emsdk folder.`)
    process.exit(1)
  }
  const cmd = `source "${envSh}" && emcc ${args.map((s) => `"${s}"`).join(' ')}`
  const result = spawnSync('bash', ['-lc', cmd], { stdio: 'inherit', cwd: root })
  return result.status ?? 1
}

const code = runEmcc()
if (code !== 0) {
  process.exit(code)
}
console.log(`Wrote ${join(outDir, 'p3hash.js')} and ${join(outDir, 'p3hash.wasm')}`)
