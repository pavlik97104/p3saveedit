/**
 * Verify all sample slots decrypt with the same rules as the browser app.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sampleDir = join(root, 'sample savefile')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')

function camDec(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.decrypt(data, false))
}

const { validateDecryptedSaveStructure } = await import(
  pathToFileURL(join(root, 'src/core/validation/save-structure.ts')).href
)
const { decryptSecureBinAuto } = await import(
  pathToFileURL(join(root, 'src/core/crypto/decrypt-pipeline.ts')).href
)
const { parseParamSfo } = await import(
  pathToFileURL(join(root, 'src/core/formats/param-sfo.ts')).href
)

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const wasm = await factory({
  locateFile: (p) => pathToFileURL(join(root, 'public', p)).href,
})

const wasmMod = {
  decryptBuffer: (data) => {
    const buf = Buffer.from(data)
    const ptr = wasm._malloc(buf.length)
    try {
      wasm.HEAPU8.set(buf, ptr)
      wasm._p3hash_decrypt_buffer(ptr, buf.length)
      return new Uint8Array(wasm.HEAPU8.subarray(ptr, ptr + buf.length))
    } finally {
      wasm._free(ptr)
    }
  },
  encryptBuffer: (data) => data,
}

let failed = 0

const slots = readdirSync(sampleDir)
  .filter((d) => /^UCES01421_DATA\d+$/i.test(d))
  .map((d) => d.replace(/^UCES01421_/i, ''))
  .sort()

for (const slot of slots) {
  const dir = join(sampleDir, `UCES01421_${slot}`)
  const raw = new Uint8Array(readFileSync(join(dir, 'SECURE.BIN')))
  let param
  const paramPath = join(dir, 'PARAM.SFO')
  if (existsSync(paramPath)) {
    param = parseParamSfo(readFileSync(paramPath).buffer)
  }

  const needsWasm = raw.byteLength === 178864
  const result = decryptSecureBinAuto(raw, {
    p3hash: needsWasm ? wasmMod : null,
    param,
  })

  if (!result.ok) {
    console.error(slot, 'FAIL', result.message)
    failed++
    continue
  }

  const dec = Buffer.from(result.decrypted)
  const hero = dec.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  console.log(
    slot,
    'OK',
    result.layers,
    'hero',
    hero,
    'pt',
    dec.readUInt32LE(0xf504),
    param?.preview?.heroName ? `param=${param.preview.heroName}` : '',
  )

  if (!validateDecryptedSaveStructure(result.decrypted, param, result.offsetBias)) {
    console.error(slot, 'FAIL post-validate')
    failed++
  }
}

process.exit(failed > 0 ? 1 : 0)
