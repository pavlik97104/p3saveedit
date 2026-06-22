import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CAMELLIA } from 'encryption-for-node'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sampleDir = join(root, 'sample savefile')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const p3h = join(root, 'p3hashlib/bin/p3h.exe')

function camDecNode(d) {
  const o = Buffer.alloc(d.length)
  for (let i = 0; i < d.length; i += 16) {
    createDecipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(d.subarray(i, i + 16))
      .copy(o, i)
  }
  return o
}

function camDecLib(data) {
  const c = new CAMELLIA()
  c.set_key(key)
  return Buffer.from(c.decrypt(data, false))
}

function p3hDec(buf) {
  const inPath = join(root, 'research/p3s-extract/_p05_in.bin')
  const outPath = join(root, 'research/p3s-extract/_p05_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, 'd'])
  return readFileSync(outPath)
}

function looksLike(data) {
  const pt = data.readUInt32LE(0x14)
  const magic = data[0] === 0xdb && data[1] === 0x07 && data[2] === 0x04
  if (data.length >= 0xf508) {
    const pt2 = data.readUInt32LE(0xf504)
    return pt > 0 && pt < 9_999_999 && (magic || pt === pt2)
  }
  return pt > 0 && pt < 9_999_999 && magic
}

function findMagic(data, max = 256) {
  for (let off = 0; off <= Math.min(max, data.length - 0x20); off++) {
    if (data[off] === 0xdb && data[off + 1] === 0x07 && data[off + 2] === 0x04) {
      const pt = data.readUInt32LE(off + 0x14)
      if (pt > 0 && pt < 9_999_999) return off
    }
  }
  return -1
}

function heroAt(data, off = 0xf1c8) {
  try {
    return data.toString('utf16le', off, off + 32).split('\0')[0]
  } catch {
    return ''
  }
}

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const wasm = await factory({
  locateFile: (p) => pathToFileURL(join(root, 'public', p)).href,
})

function wasmP3h(buf) {
  const ptr = wasm._malloc(buf.length)
  try {
    wasm.HEAPU8.set(buf, ptr)
    wasm._p3hash_decrypt_buffer(ptr, buf.length)
    return Buffer.from(wasm.HEAPU8.subarray(ptr, ptr + buf.length))
  } finally {
    wasm._free(ptr)
  }
}

const dirs = readdirSync(sampleDir).filter((d) => d.includes('DATA'))
console.log('Sample folders:', dirs.join(', '))

for (const dir of dirs.sort()) {
  const securePath = join(sampleDir, dir, 'SECURE.BIN')
  if (!existsSync(securePath)) {
    console.log('\n', dir, 'NO SECURE.BIN')
    continue
  }
  const raw = readFileSync(securePath)
  console.log('\n===', dir, 'size', raw.length, '===')

  let paramHero = ''
  const paramPath = join(sampleDir, dir, 'PARAM.SFO')
  if (existsSync(paramPath)) {
    const param = readFileSync(paramPath).toString('utf8')
    const m = param.match(/Uberhero:\s*([^\r\n]+)/i)
    if (m) paramHero = m[1].trim()
    console.log('PARAM hero:', paramHero || '(none)')
  }

  const trials = []
  const body = raw.subarray(0, Math.min(178848, raw.length))

  if (raw.length === 178848) {
    trials.push(['cam', () => camDecLib(raw)])
  }
  if (raw.length === 178864) {
    trials.push(
      ['p3h(cam(body))', () => wasmP3h(camDecLib(body))],
      ['p3h(cam(full))', () => wasmP3h(camDecLib(raw))],
      ['cam(p3h(body))', () => camDecLib(wasmP3h(body))],
      ['cam(p3h(full))', () => camDecLib(wasmP3h(raw))],
      ['p3hExe(cam(body))', () => p3hDec(camDecNode(body))],
      ['p3hExe(cam(full))', () => p3hDec(camDecNode(raw))],
      ['cam(body)', () => camDecLib(body)],
      ['cam(full)', () => camDecLib(raw)],
      ['p3h(body)', () => wasmP3h(body)],
      ['p3h(full)', () => wasmP3h(raw)],
    )
  }

  let anyOk = false
  for (const [label, fn] of trials) {
    try {
      const dec = fn()
      const magicOff = findMagic(dec)
      const ok = magicOff >= 0 || looksLike(dec)
      if (ok) {
        anyOk = true
        const off = magicOff >= 0 ? magicOff : 0
        const h = heroAt(dec, off + 0xf1c8)
        console.log(
          '  OK',
          label,
          'magic@',
          magicOff,
          'hero',
          h,
          'pt',
          dec.readUInt32LE(off + 0x14),
          'class',
          dec.readUInt32LE(off + 0xf280),
          'lvl',
          dec.readUInt32LE(off + 0xf294),
        )
      }
    } catch (e) {
      console.log('  ERR', label, e.message)
    }
  }
  if (!anyOk) {
    console.log('  NO candidate passed')
    const ent = (buf) => {
      const f = {}
      for (const b of buf) f[b] = (f[b] || 0) + 1
      let h = 0
      const n = buf.length
      for (const c of Object.values(f)) h -= (c / n) * Math.log2(c / n)
      return h.toFixed(2)
    }
    console.log('  raw entropy', ent(raw))
    console.log('  cam(body) entropy', ent(camDecLib(body)))
    console.log('  p3h(cam(body)) entropy', ent(wasmP3h(camDecLib(body))))
  }
}
