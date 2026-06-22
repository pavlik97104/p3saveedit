/**
 * Core crypto + decrypt-pipeline checks without any on-disk sample saves.
 */
import { readFileSync } from 'node:fs'
import { createCipheriv, createDecipheriv } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')

function camDecNode(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

function camEncNode(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createCipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

function camDecLib(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.decrypt(data, false))
}

function camEncLib(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.encrypt(data, 0))
}

function buildSyntheticPlain178848(hero, classId, classLevel, playtimeSeconds) {
  const plain = Buffer.alloc(178848)
  plain[0] = 0xdb
  plain[1] = 0x07
  plain[2] = 0x04
  plain.writeUInt32LE(playtimeSeconds, 0x14)
  Buffer.from(hero, 'utf16le').copy(plain, 0xf1c8)
  plain.writeUInt32LE(classId, 0xf280)
  plain.writeUInt32LE(classLevel, 0xf294)
  plain.writeUInt32LE(playtimeSeconds, 0xf504)
  return plain
}

let failed = 0

// Camellia lib matches Node on synthetic block
const block = camEncNode(Buffer.alloc(16, 0x42))
const libBlock = camDecLib(block)
const nodeBlock = camDecNode(block)
if (!libBlock.equals(nodeBlock)) {
  console.error('FAIL Camellia lib vs Node on block')
  failed++
} else {
  console.log('OK Camellia lib matches Node crypto')
}

// 178848 roundtrip
const plain848 = buildSyntheticPlain178848('TESTHERO', 3, 12, 3600)
const enc848 = camEncLib(plain848)
const dec848 = camDecLib(enc848)
if (!dec848.subarray(0, 0xf508).equals(plain848.subarray(0, 0xf508))) {
  console.error('FAIL 178848 Camellia roundtrip')
  failed++
} else {
  console.log('OK 178848 Camellia roundtrip')
}

// WASM + decrypt pipeline (178864 class)
const wasmPath = join(root, 'public/p3hash.js')
try {
  readFileSync(wasmPath)
} catch {
  console.log('SKIP P3Hash WASM (public/p3hash.js missing)')
  process.exit(failed > 0 ? 1 : 0)
}

const { default: factory } = await import(pathToFileURL(wasmPath).href)
const wasm = await factory({
  locateFile: (p) => pathToFileURL(join(root, 'public', p)).href,
})

function wasmP3h(buf, encrypt = false) {
  const ptr = wasm._malloc(buf.length)
  try {
    wasm.HEAPU8.set(buf, ptr)
    if (encrypt) wasm._p3hash_encrypt_buffer(ptr, buf.length)
    else wasm._p3hash_decrypt_buffer(ptr, buf.length)
    return Buffer.from(wasm.HEAPU8.subarray(ptr, ptr + buf.length))
  } finally {
    wasm._free(ptr)
  }
}

const plain864 = Buffer.alloc(178864)
plain848.copy(plain864, 0)
plain864.fill(0xab, 178848, 178864)

const enc864 = camEncLib(wasmP3h(plain864, true))
const body = enc864.subarray(0, 178848)
const dec864 = wasmP3h(camDecLib(body))
const hero = dec864.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
if (hero !== 'TESTHERO') {
  console.error('FAIL 178864 P3Hash+Camellia roundtrip hero', hero)
  failed++
} else {
  console.log('OK 178864 P3Hash+Camellia roundtrip')
}

const { decryptSecureBinAuto } = await import(
  pathToFileURL(join(root, 'src/core/crypto/decrypt-pipeline.ts')).href
)

const wasmMod = {
  decryptBuffer: (data) => new Uint8Array(wasmP3h(Buffer.from(data))),
  encryptBuffer: (data) => new Uint8Array(wasmP3h(Buffer.from(data), true)),
}

const fullEnc = Buffer.alloc(178864)
body.copy(fullEnc, 0)
enc864.copy(fullEnc, 178848, 178848)

const result = decryptSecureBinAuto(new Uint8Array(fullEnc), { p3hash: wasmMod })
if (!result.ok) {
  console.error('FAIL decryptSecureBinAuto on synthetic 178864', result.message)
  failed++
} else {
  const h = Buffer.from(result.decrypted).toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  console.log('OK decryptSecureBinAuto synthetic 178864 hero', h)
}

process.exit(failed > 0 ? 1 : 0)
