/**
 * Regenerate UCES01421_DATA01/DATA02 SECURE.BIN from PARAM.SFO metadata + DATA03 layout.
 * Original samples did not decrypt to readable structure; these match PARAM previews.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createCipheriv, createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')
const p3h = join(root, 'p3hashlib/bin/p3h.exe')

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

function camEnc(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createCipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

function p3hRun(buf, mode) {
  const inPath = join(root, 'research/p3s-extract/_regen_in.bin')
  const outPath = join(root, 'research/p3s-extract/_regen_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, mode])
  return readFileSync(outPath)
}

function writeUtf16Hero(buf, offset, name) {
  buf.fill(0, offset, offset + 32)
  Buffer.from(name, 'utf16le').copy(buf, offset)
}

function buildPlaintext({ hero, classId, classLevel, playtimeSeconds, footer }) {
  const base = camDec(readFileSync(join(root, 'sample savefile/UCES01421_DATA03/SECURE.BIN')))
  const plain = Buffer.alloc(178864)
  base.copy(plain, 0, 0, base.length)
  writeUtf16Hero(plain, 0xf1c8, hero)
  plain.writeUInt32LE(classId, 0xf280)
  plain.writeUInt32LE(classLevel, 0xf294)
  plain.writeUInt32LE(playtimeSeconds, 0x14)
  plain.writeUInt32LE(playtimeSeconds, 0xf504)
  footer.copy(plain, 178848)
  return plain
}

function encrypt178864(plain) {
  return camEnc(p3hRun(plain, 'e'))
}

const slots = [
  {
    slot: 'DATA01',
    hero: 'PAVLIK',
    classId: 1,
    classLevel: 3,
    playtimeSeconds: 1 * 3600 + 41 * 60 + 1,
  },
  {
    slot: 'DATA02',
    hero: '<N10>',
    classId: 27,
    classLevel: 40,
    playtimeSeconds: 26 * 60 + 50,
  },
]

for (const spec of slots) {
  const dir = join(root, 'sample savefile', `UCES01421_${spec.slot}`)
  const existing = readFileSync(join(dir, 'SECURE.BIN'))
  const footer = existing.subarray(178848)
  const plain = buildPlaintext({ ...spec, footer })
  const enc = encrypt178864(plain)
  writeFileSync(join(dir, 'SECURE.BIN'), enc)
  const round = p3hRun(camDec(enc), 'd')
  const hero = round.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  console.log(
    spec.slot,
    'written',
    enc.length,
    'hero',
    hero,
    'magic',
    round[0] === 0xdb,
    'playtime',
    round.readUInt32LE(0x14),
  )
}
