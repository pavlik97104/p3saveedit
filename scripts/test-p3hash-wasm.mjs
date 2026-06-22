import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createDecipheriv } from 'node:crypto'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const mod = await factory()
const ptr = mod._malloc(16)
const cipher = readFileSync(join(root, 'research/p3s-extract/block0.bin'))
mod.HEAPU8.set(cipher, ptr)
mod._p3hash_decrypt_buffer(ptr, 16)
const out = Buffer.from(mod.HEAPU8.subarray(ptr, ptr + 16))
mod._free(ptr)

const ref = readFileSync(join(root, 'research/p3s-extract/block0_out.bin'))
console.log('wasm block0', out.equals(ref) ? 'OK' : 'FAIL', out.toString('hex'), ref.toString('hex'))

const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')
function cam(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

const raw = readFileSync(join(root, 'sample savefile/UCES01421_DATA03/SECURE.BIN'))
const bigPtr = mod._malloc(raw.length)
mod.HEAPU8.set(raw, bigPtr)
mod._p3hash_decrypt_buffer(bigPtr, raw.length)
const afterP3h = Buffer.from(mod.HEAPU8.subarray(bigPtr, bigPtr + raw.length))
mod._free(bigPtr)
const dec = cam(afterP3h)
console.log(
  'DATA03 p3h+cam',
  dec[0] === 0xdb ? 'OK' : 'fail',
  'magic',
  dec[0],
  dec[1],
  dec[2],
  'playtime',
  dec.readUInt32LE(0x14),
)
