import { createDecipheriv } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decryptP3Hash } from '../src/core/crypto/p3hash-generated.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sampleDir = join(root, 'sample savefile')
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

let failed = 0

for (const slot of ['DATA01', 'DATA02', 'DATA03', 'DATA04']) {
  const path = join(sampleDir, `UCES01421_${slot}`, 'SECURE.BIN')
  if (!existsSync(path)) {
    console.log(`skip ${slot} (no sample)`)
    continue
  }
  const raw = new Uint8Array(readFileSync(path))
  console.log(`${slot} size=${raw.length}`)

  const pipelines = [
    ['camellia', (d) => decryptCamellia(Buffer.from(d))],
    ['p3hash+camellia', (d) => decryptCamellia(decryptP3Hash(d))],
    ['p3hash', (d) => Buffer.from(decryptP3Hash(d))],
  ]

  for (const [label, fn] of pipelines) {
    try {
      const trial = fn(raw)
      const ok = looksLikeDecryptedSave(trial)
      console.log(`  ${label}: ${ok ? 'OK' : 'fail'} magic=${trial[0]},${trial[1]},${trial[2]},${trial[3]}`)
    } catch (e) {
      console.log(`  ${label}: error ${e.message}`)
      failed++
    }
  }
}

process.exit(failed > 0 ? 1 : 0)
