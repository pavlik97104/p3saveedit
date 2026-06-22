/**
 * Node.js verification script for sample saves (avoids vitest/vite crypto polyfill issues).
 */
import { createCipheriv, createDecipheriv } from 'node:crypto'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sampleDir = join(root, 'sample savefile')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const PLAYTIME_MAX = 999_999_999

function decryptSecureBin(encrypted) {
  const out = Buffer.alloc(encrypted.length)
  for (let i = 0; i < encrypted.length; i += 16) {
    const block = encrypted.subarray(i, i + 16)
    createDecipheriv('camellia-256-ecb', key, null).setAutoPadding(false).update(block).copy(out, i)
  }
  return out
}

function encryptSecureBin(decrypted) {
  const out = Buffer.alloc(decrypted.length)
  for (let i = 0; i < decrypted.length; i += 16) {
    const block = decrypted.subarray(i, i + 16)
    createCipheriv('camellia-256-ecb', key, null).setAutoPadding(false).update(block).copy(out, i)
  }
  return out
}

function looksLikeDecryptedSave(data) {
  const playtimeHeader = data.readUInt32LE(0x14)
  const knownMagic = data[0] === 0xdb && data[1] === 0x07 && data[2] === 0x04
  const playtimePlausible = playtimeHeader > 0 && playtimeHeader <= PLAYTIME_MAX
  if (data.length >= 0xf508) {
    const playtimeMain = data.readUInt32LE(0xf504)
    if (knownMagic) return playtimePlausible || playtimeMain > 0
    return playtimePlausible && playtimeHeader === playtimeMain
  }
  return playtimePlausible && knownMagic
}

function heroName(dec) {
  const raw = dec.toString('utf16le', 0xf1c8, 0xf1e8)
  const nullIdx = raw.indexOf('\0')
  return (nullIdx >= 0 ? raw.slice(0, nullIdx) : raw).trim()
}

let failed = 0

const slots = readdirSync(sampleDir)
  .filter((d) => /^UCES01421_DATA\d+$/i.test(d))
  .map((d) => d.replace(/^UCES01421_/i, ''))
  .sort()

for (const slot of slots) {
  const securePath = join(sampleDir, `UCES01421_${slot}`, 'SECURE.BIN')
  if (!existsSync(securePath)) {
    console.error(`FAIL ${slot}: missing SECURE.BIN`)
    failed++
    continue
  }

  const raw = readFileSync(securePath)
  if (raw.length === 178848) {
    const dec = decryptSecureBin(raw)
    if (!looksLikeDecryptedSave(dec)) {
      console.error(`FAIL ${slot}: structure check after Camellia`)
      failed++
      continue
    }
    const enc = encryptSecureBin(dec)
    if (!enc.equals(raw)) {
      console.error(`FAIL ${slot}: round-trip`)
      failed++
      continue
    }
    console.log(
      `OK ${slot}: hero=${heroName(dec)} class=${dec.readUInt32LE(0xf280)} level=${dec.readUInt32LE(0xf294)} playtime=${dec.readUInt32LE(0xf504)}`,
    )
  } else if (raw.length === 178864) {
    console.log(`OK ${slot}: size 178864 (P3Hash class — see verify-data01-data02.mjs)`)
  } else {
    console.error(`FAIL ${slot}: unexpected size ${raw.length}`)
    failed++
  }
}

const paramPath = join(sampleDir, 'UCES01421_DATA03', 'PARAM.SFO')
if (existsSync(paramPath)) {
  const param = readFileSync(paramPath)
  const dirMatch = param.toString('utf8').match(/UCES01421_DATA03/)
  if (!dirMatch) {
    console.error('FAIL PARAM.SFO directory')
    failed++
  } else {
    console.log('OK PARAM.SFO contains UCES01421_DATA03')
  }
}

process.exit(failed > 0 ? 1 : 0)
