import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const dir = join(root, 'sample savefile/UCES01421_DATA05')
const raw = readFileSync(join(dir, 'SECURE.BIN'))

const c = new CAMELLIA()
c.set_key(key)
const dec = Buffer.from(c.decrypt(raw, false))

console.log('size', dec.length)
console.log('first 32 bytes', dec.subarray(0, 32).toString('hex'))

for (let off = 0; off < 256; off += 4) {
  const pt = dec.readUInt32LE(off + 0x14)
  if (pt > 60 && pt < 9_999_999) {
    const b0 = dec[off]
    const b1 = dec[off + 1]
    const b2 = dec[off + 2]
    if (b0 === 0xdb && b1 === 0x07 && b2 === 0x04) {
      console.log('magic at', off, 'pt', pt)
    }
  }
}

// scan for utf16 hero-like strings near 0xf1c8
for (let off = 0xf000; off < 0xf400; off += 2) {
  const s = dec.toString('utf16le', off, off + 40).split('\0')[0]
  if (s.length >= 2 && s.length <= 16 && /^[\x20-\x7E<>\[\]0-9]+$/.test(s)) {
    console.log('utf16@', off.toString(16), JSON.stringify(s))
  }
}

// PARAM.SFO
if (existsSync(join(dir, 'PARAM.SFO'))) {
  const param = readFileSync(join(dir, 'PARAM.SFO'))
  console.log('\nPARAM excerpt:')
  console.log(param.toString('utf8').slice(0, 2000))
}

// key offsets from offsets.ts
const OFF = { playtime: 0x14, heroName: 0xf1c8, classId: 0xf280, classLevel: 0xf294, playtimeHeader: 0xf504 }
console.log('\nAt standard offsets:')
console.log('magic', dec.subarray(0, 4).toString('hex'))
console.log('playtime@14', dec.readUInt32LE(OFF.playtime))
console.log('hero', JSON.stringify(dec.toString('utf16le', OFF.heroName, OFF.heroName + 32).split('\0')[0]))
console.log('class', dec.readUInt32LE(OFF.classId))
console.log('level', dec.readUInt32LE(OFF.classLevel))
console.log('playtime@f504', dec.readUInt32LE(OFF.playtimeHeader))

// entropy check - is it decrypted?
function entropy(buf) {
  const f = {}
  for (const b of buf) f[b] = (f[b] || 0) + 1
  let h = 0
  const n = buf.length
  for (const c of Object.values(f)) h -= (c / n) * Math.log2(c / n)
  return h
}
console.log('entropy decrypted', entropy(dec).toFixed(2))
