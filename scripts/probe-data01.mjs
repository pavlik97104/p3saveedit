import { readFileSync, writeFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')
const p3h = join(root, 'p3hashlib/bin/p3h.exe')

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

function p3hDec(inPath, outPath) {
  execFileSync(p3h, [inPath, outPath, 'd'])
  return readFileSync(outPath)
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

const rawPath = join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN')
const raw = readFileSync(rawPath)
const tmp = join(root, 'research/p3s-extract')

const p3hData = p3hDec(rawPath, join(tmp, 'DATA01_p3h.bin'))
const camRaw = cam(raw)
const p3hCam = cam(p3hData)
writeFileSync(join(tmp, 'cam_full.bin'), camRaw)
const camP3h = p3hDec(join(tmp, 'cam_full.bin'), join(tmp, 'cam_p3h.bin'))

const variants = [
  ['raw', raw],
  ['cam', camRaw],
  ['p3h', p3hData],
  ['p3h+cam', p3hCam],
  ['cam+p3h', camP3h],
  ['cam tail', Buffer.concat([camRaw.subarray(0, 16), cam(raw.subarray(16))])],
  ['p3h+cam tail', Buffer.concat([p3hData.subarray(0, 16), cam(p3hData.subarray(16))])],
  ['skip16 cam', cam(raw.subarray(16))],
  ['skip16 p3h+cam', cam(p3hData.subarray(16))],
  ['raw skip16 cam on rest', Buffer.concat([raw.subarray(0, 16), cam(raw.subarray(16))])],
  ['p3h skip16 cam rest', Buffer.concat([p3hData.subarray(0, 16), cam(p3hData.subarray(16))])],
]

for (const [label, data] of variants) {
  console.log('===', label, 'len', data.length, '===')
  console.log(' PAVLIK', findUtf16('PAVLIK', data))
  console.log(' Yarida class id 1', findU32(1, data).filter((x) => x > 0xf000).slice(0, 4))
  console.log(' playtime6061', findU32(6061, data).slice(0, 6))
  console.log(' magic', data.indexOf(Buffer.from([0xdb, 0x07, 0x04])))
}
