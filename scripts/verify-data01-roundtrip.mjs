/**
 * Round-trip: decrypt DATA01/02 → re-encrypt → decrypt again.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const p3h = join(root, 'p3hashlib/bin/p3h.exe')

function camDec(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.decrypt(data, false))
}

function camEnc(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.encrypt(data, 0))
}

function p3hRun(buf, mode) {
  const inPath = join(root, 'research/p3s-extract/_rt_in.bin')
  const outPath = join(root, 'research/p3s-extract/_rt_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, mode])
  return readFileSync(outPath)
}

function decrypt178864(raw, wasmP3h) {
  const body = raw.subarray(0, 178848)
  return wasmP3h(camDec(body))
}

function encrypt178864(plain, wasmP3h) {
  return camEnc(wasmP3h(plain))
}

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const wasm = await factory({
  locateFile: (p) => pathToFileURL(join(root, 'public', p)).href,
})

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

function wasmP3hEnc(buf) {
  const ptr = wasm._malloc(buf.length)
  try {
    wasm.HEAPU8.set(buf, ptr)
    wasm._p3hash_encrypt_buffer(ptr, buf.length)
    return Buffer.from(wasm.HEAPU8.subarray(ptr, ptr + buf.length))
  } finally {
    wasm._free(ptr)
  }
}

let failed = 0

for (const slot of ['DATA01', 'DATA02']) {
  const raw = readFileSync(join(root, 'sample savefile', `UCES01421_${slot}`, 'SECURE.BIN'))
  const dec = decrypt178864(raw, wasmP3h)
  const full = Buffer.alloc(178864)
  dec.copy(full, 0)
  raw.copy(full, 178848, 178848)
  const reenc = encrypt178864(full, wasmP3hEnc)
  const dec2 = decrypt178864(reenc, wasmP3h)
  const hero = dec2.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  const hero0 = dec.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  if (hero !== hero0) {
    console.error(slot, 'roundtrip hero mismatch', hero0, '->', hero)
    failed++
  } else {
    console.log(slot, 'roundtrip OK hero', hero)
  }
}

process.exit(failed > 0 ? 1 : 0)
