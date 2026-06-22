import { readFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')

function camNode(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

function findUtf16(s, data) {
  return data.indexOf(Buffer.from(s, 'utf16le'))
}

function findU32(v, data) {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(v)
  const hits = []
  let i = 0
  while ((i = data.indexOf(b, i)) >= 0) {
    hits.push(i)
    i++
  }
  return hits
}

const data03 = readFileSync(join(root, 'sample savefile/UCES01421_DATA03/SECURE.BIN'))
const dec03 = camNode(data03)
console.log('DATA03 decrypted hero Kami @', findUtf16('Kami', dec03))
console.log('DATA03 playtime @0x14', dec03.readUInt32LE(0x14))
console.log('DATA03 magic', dec03.slice(0, 4).toString('hex'))

const data01 = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))
const dec01Cam = camNode(data01)

console.log('\nDATA01 camellia - search PAVLIK', findUtf16('PAVLIK', dec01Cam))
console.log('DATA01 camellia - search playtime 6061', findU32(6061, dec01Cam).slice(0, 10))

// Try offset-shifted reads on camellia-decrypted DATA01
for (const shift of [0, 0x10, -0x10, 0x20]) {
  const heroOff = 0xf1c8 + shift
  const ptOff = 0x14 + shift
  if (heroOff < 0 || ptOff < 0 || heroOff + 32 > dec01Cam.length) continue
  const name = dec01Cam.toString('utf16le', heroOff, heroOff + 32).split('\0')[0]
  const pt = dec01Cam.readUInt32LE(ptOff)
  console.log(`shift ${shift.toString(16)} hero@${heroOff.toString(16)}=${JSON.stringify(name)} pt@${ptOff.toString(16)}=${pt}`)
}

// Compare first 64 bytes of DATA03 decrypted vs DATA01 decrypted at various offsets
for (const off of [0, 16, 32]) {
  const slice = dec01Cam.subarray(off, off + 16)
  const match03 = slice.equals(dec03.subarray(0, 16))
  console.log(`DATA01 dec offset ${off} matches DATA03 head:`, match03, slice.toString('hex'))
}

// XOR diff between raw DATA01 and DATA03 (first 178848)
const minLen = Math.min(data01.length, data03.length)
let sameBlocks = 0
for (let i = 0; i < minLen; i += 16) {
  if (data01.subarray(i, i + 16).equals(data03.subarray(i, i + 16))) sameBlocks++
}
console.log(`\nSame 16-byte blocks in raw DATA01 vs DATA03 (first ${minLen}):`, sameBlocks)
