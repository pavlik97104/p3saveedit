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
  const inPath = join(root, 'research/p3s-extract/_enc_in.bin')
  const outPath = join(root, 'research/p3s-extract/_enc_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, mode])
  return readFileSync(outPath)
}

const plain03 = camDec(readFileSync(join(root, 'sample savefile/UCES01421_DATA03/SECURE.BIN')))
const data01 = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))

const variants = []

// pad plain to 178848 with zeros at end
const paddedEnd = Buffer.alloc(178848)
plain03.copy(paddedEnd, 0, 0, plain03.length)
variants.push(['plain03 pad end + p3h + cam', camEnc(p3hRun(paddedEnd, 'e'))])

// pad at start
const paddedStart = Buffer.alloc(178848)
plain03.copy(paddedStart, 16, 0, plain03.length)
variants.push(['16 zero prefix + plain03 + p3h + cam', camEnc(p3hRun(paddedStart, 'e'))])

// plain + 16 footer zeros then encrypt whole 178864
const withFooter = Buffer.alloc(178864)
plain03.copy(withFooter, 0, 0, plain03.length)
variants.push(['plain03 + footer + p3h + cam', camEnc(p3hRun(withFooter, 'e'))])

// only p3h+cam on 178848 without footer
variants.push(['plain03 p3h+cam 178848', camEnc(p3hRun(plain03, 'e'))])

for (const [label, enc] of variants) {
  const sameLen = enc.length === data01.length
  let sameBytes = 0
  const n = Math.min(enc.length, data01.length)
  for (let i = 0; i < n; i++) if (enc[i] === data01[i]) sameBytes++
  console.log(label, 'len', enc.length, 'match bytes', sameBytes, '/', n, sameLen ? '' : `(enc ${enc.length})`)
}

// roundtrip DATA01: if we cam->p3h decrypt, then p3h->cam encrypt, get back raw?
const dec = p3hRun(camDec(data01), 'd')
const reenc = camEnc(p3hRun(dec, 'e'))
console.log('\nroundtrip cam->p3h then p3h->cam equals raw', reenc.equals(data01))
console.log('roundtrip len', reenc.length, data01.length)
