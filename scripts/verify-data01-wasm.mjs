import { readFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')

function camDec(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const wasm = await factory()

function wasmP3h(buf) {
  const ptr = wasm._malloc(buf.length)
  try {
    wasm.HEAPU8.set(buf, ptr)
    wasm._p3hash_decrypt_buffer(ptr, buf.length)
    return Buffer.from(wasm.HEAPU8.subarray(ptr, ptr + buf.length))
  } finally {
    wasm._free(ptr)
  }
}

function p3hExe(buf) {
  const inPath = join(root, 'research/p3s-extract/_w_in.bin')
  const outPath = join(root, 'research/p3s-extract/_w_out.bin')
  readFileSync // satisfy
  const { writeFileSync } = await import('node:fs')
  writeFileSync(inPath, buf)
  execFileSync(join(root, 'p3hashlib/bin/p3h.exe'), [inPath, outPath, 'd'])
  return readFileSync(outPath)
}

const raw = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))
const afterCam = camDec(raw)
const wasmOut = wasmP3h(afterCam)
const exeOut = p3hExe(afterCam)
console.log('wasm vs exe', wasmOut.equals(exeOut))

import { decryptSecureBinAuto, validateDecryptedSave } from '../src/core/crypto/decrypt-pipeline.ts'
import { pathToFileURL as ptfu } from 'node:url'

// dynamic import with ts - skip, test validation manually
console.log('validate', validateDecryptedSave(new Uint8Array(wasmOut)))
