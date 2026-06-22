/**
 * Verify DATA01/DATA02 decrypt using the same Camellia lib as the browser app.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sampleDir = join(root, 'sample savefile')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const p3h = join(root, 'p3hashlib/bin/p3h.exe')

function camDecLib(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.decrypt(data, false))
}

function p3hDec(buf) {
  const inPath = join(root, 'research/p3s-extract/_v_in.bin')
  const outPath = join(root, 'research/p3s-extract/_v_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, 'd'])
  return readFileSync(outPath)
}

function looksLikeDecryptedSave(data) {
  const playtimeHeader = data.readUInt32LE(0x14)
  const knownMagic = data[0] === 0xdb && data[1] === 0x07 && data[2] === 0x04
  const playtimePlausible = playtimeHeader > 0 && playtimeHeader < 9_999_999
  if (data.length >= 0xf508) {
    const playtimeMain = data.readUInt32LE(0xf504)
    return playtimePlausible && (playtimeHeader === playtimeMain || knownMagic)
  }
  return playtimePlausible && knownMagic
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

let failed = 0

for (const slot of ['DATA01', 'DATA02']) {
  const raw = readFileSync(join(sampleDir, `UCES01421_${slot}`, 'SECURE.BIN'))
  const body = raw.subarray(0, 178848)

  const afterCam = camDecLib(body)
  const dec = wasmP3h(afterCam)
  const decExe = p3hDec(camDecLib(body))

  if (!dec.equals(decExe)) {
    console.error(slot, 'wasm vs exe mismatch after camellia-lib + wasm')
    failed++
  }

  if (!looksLikeDecryptedSave(dec)) {
    console.error(slot, 'structure check failed')
    failed++
    continue
  }

  const hero = dec.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  console.log(slot, 'OK hero', hero, 'playtime', dec.readUInt32LE(0x14))
}

process.exit(failed > 0 ? 1 : 0)
