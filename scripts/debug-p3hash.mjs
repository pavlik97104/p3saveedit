import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  decryptP3Hash,
  encryptP3Hash,
} from '../src/core/crypto/p3hash-generated.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const raw = new Uint8Array(
  readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN')),
)

function readBlock(data, offset) {
  const view = new DataView(data.buffer, data.byteOffset + offset, 16)
  return [
    view.getUint32(0, true),
    view.getUint32(4, true),
    view.getUint32(8, true),
    view.getUint32(12, true),
  ]
}

// Round-trip first non-zero block
for (let i = 0; i < raw.length; i += 16) {
  const block = readBlock(raw, i)
  const sum = (block[0] + block[1] + block[2] + block[3]) >>> 0
  if (sum === 0) continue
  const enc = encryptP3Hash(raw.subarray(i, i + 16))
  const dec = decryptP3Hash(enc)
  const ok = dec.every((b, j) => b === raw[i + j])
  console.log('decrypt(encrypt(x))==x', ok)

  const decOnce = decryptP3Hash(raw.subarray(i, i + 16))
  const encBack = encryptP3Hash(decOnce)
  const ok2 = encBack.every((b, j) => b === raw[i + j])
  console.log('encrypt(decrypt(cipher))==cipher', ok2)
  console.log(' orig', block.map((x) => x.toString(16)))
  console.log(' d(e)', readBlock(dec, 0).map((x) => x.toString(16)))
  console.log(' e(d)', readBlock(encBack, 0).map((x) => x.toString(16)))
  break
}

// Try camellia then p3hash
import { createDecipheriv, createCipheriv } from 'node:crypto'
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
function decryptCamellia(data) {
  const out = Buffer.alloc(data.length)
  for (let i = 0; i < data.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(Buffer.from(data.subarray(i, i + 16)))
      .copy(out, i)
  }
  return out
}

const orders = [
  ['p3hash->camellia', (d) => decryptCamellia(decryptP3Hash(d))],
  ['camellia->p3hash', (d) => decryptP3Hash(decryptCamellia(d))],
  ['p3hash only tail', (d) => {
    const out = Buffer.from(d)
    const tail = decryptP3Hash(d.subarray(16))
    tail.copy(out, 16)
    return out
  }],
  ['camellia only tail', (d) => {
    const out = Buffer.from(d)
    const tail = decryptCamellia(d.subarray(16))
    tail.copy(out, 16)
    return out
  }],
]

for (const [label, fn] of orders) {
  const trial = fn(Buffer.from(raw))
  const magic = [trial[0], trial[1], trial[2], trial[3]]
  const pt = trial.readUInt32LE(0x14)
  const ok = pt > 0 && pt < 9999999 && (magic[0] === 0xdb || trial.readUInt32LE(0xf504) === pt)
  console.log(label, ok ? 'OK' : 'fail', 'magic', magic, 'playtime@14', pt)
}
