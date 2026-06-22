import { readFileSync, writeFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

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

function p3hDec(buf) {
  const inPath = join(root, 'research/p3s-extract/_scan_in.bin')
  const outPath = join(root, 'research/p3s-extract/_scan_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(join(root, 'p3hashlib/bin/p3h.exe'), [inPath, outPath, 'd'])
  return readFileSync(outPath)
}

function decryptData01() {
  const raw = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))
  return p3hDec(camDec(raw))
}

function findAll(data, pattern) {
  const hits = []
  let i = 0
  while ((i = data.indexOf(pattern, i)) >= 0) {
    hits.push(i)
    i++
  }
  return hits
}

const dec = decryptData01()
writeFileSync(join(root, 'research/p3s-extract/DATA01_decrypted.bin'), dec)

console.log('size', dec.length)
console.log('PAVLIK utf16', findAll(dec, Buffer.from('PAVLIK', 'utf16le')))
console.log('PAVLIK ascii', findAll(dec, Buffer.from('PAVLIK', 'ascii')))
console.log('Yarida utf16', findAll(dec, Buffer.from('Yarida', 'utf16le')))

const pt = Buffer.alloc(4)
pt.writeUInt32LE(6061)
console.log('playtime 6061', findAll(dec, pt))

const lvl = Buffer.alloc(4)
lvl.writeUInt32LE(3)
const class1 = Buffer.alloc(4)
class1.writeUInt32LE(1)
console.log('level 3 (first 20)', findAll(dec, lvl).slice(0, 20))
console.log('class id 1 near hero', findAll(dec, class1).filter((o) => o > 0xf000).slice(0, 10))

// Compare with DATA03 offsets
const dec03 = camDec(readFileSync(join(root, 'sample savefile/UCES01421_DATA03/SECURE.BIN')))
console.log('\nDATA03 hero offset', dec03.indexOf(Buffer.from('Kami', 'utf16le')))
console.log('DATA03 class', dec03.readUInt32LE(0xf280), 'level', dec03.readUInt32LE(0xf294))

// Scan for utf16 strings length >= 4 printable
const found = []
for (let i = 0; i < dec.length - 8; i += 2) {
  let s = ''
  for (let j = i; j < i + 64; j += 2) {
    const c = dec.readUInt16LE(j)
    if (c >= 0x20 && c < 0x7f) s += String.fromCharCode(c)
    else break
  }
  if (s.length >= 4 && /^[A-Za-z0-9 _-]+$/.test(s)) found.push([s, i])
}
found.sort((a, b) => b[0].length - a[0].length)
console.log('\nTop utf16 strings:', found.slice(0, 15))
