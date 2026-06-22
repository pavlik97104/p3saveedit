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

function p3hDecBuf(buf) {
  const inPath = join(root, 'research/p3s-extract/_tmp_in.bin')
  const outPath = join(root, 'research/p3s-extract/_tmp_out.bin')
  writeFileSync(inPath, buf)
  execFileSync(p3h, [inPath, outPath, 'd'])
  return readFileSync(outPath)
}

function looks(data) {
  const pt = data.readUInt32LE(0x14)
  const name = data.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  const pavlik = data.indexOf(Buffer.from('PAVLIK', 'utf16le'))
  const magic = data[0] === 0xdb && data[1] === 0x07 && data[2] === 0x04
  return { magic, pt, name, pavlik, ok: magic && pt > 0 && pt < 9_999_999 }
}

function pipeline(label, fn) {
  try {
    const data = fn()
    const r = looks(data)
    console.log(label, r.ok ? 'OK' : 'fail', JSON.stringify(r))
  } catch (e) {
    console.log(label, 'error', e.message)
  }
}

const raw = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))

// 178848 payload embedded in 178864
pipeline('cam(bytes 16..end)', () => cam(raw.subarray(16)))
pipeline('p3h->cam(bytes 16..end)', () => cam(p3hDecBuf(raw.subarray(16))))
pipeline('cam->p3h(bytes 16..end)', () => p3hDecBuf(cam(raw.subarray(16))))

// prepend decrypted head from block0
const block0plain = readFileSync(join(root, 'research/p3s-extract/block0_out.bin'))
pipeline('block0plain + cam(tail)', () =>
  Buffer.concat([block0plain, cam(raw.subarray(16))]),
)
pipeline('block0plain + cam->p3h(tail)', () =>
  Buffer.concat([block0plain, p3hDecBuf(cam(raw.subarray(16)))]),
)

// last 178848 bytes of file
pipeline('cam(last 178848)', () => cam(raw.subarray(raw.length - 178848)))
pipeline('cam->p3h(last 178848)', () => p3hDecBuf(cam(raw.subarray(raw.length - 178848))))

// first block cam only + rest cam->p3h
pipeline('cam(b0)+cam->p3h(16..)', () =>
  Buffer.concat([cam(raw.subarray(0, 16)), p3hDecBuf(cam(raw.subarray(16)))]),
)
pipeline('p3h(b0)+cam->p3h(16..)', () =>
  Buffer.concat([p3hDecBuf(raw.subarray(0, 16)), p3hDecBuf(cam(raw.subarray(16)))]),
)

// Yarida = class 1, playtime 6061 = 0x17ad
const pt = 6061
for (const [label, data] of [
  ['full cam->p3h', p3hDecBuf(cam(raw))],
  ['cam tail', cam(raw.subarray(16))],
]) {
  const hits = []
  const b = Buffer.alloc(4)
  b.writeUInt32LE(pt)
  let i = 0
  while ((i = data.indexOf(b, i)) >= 0) {
    hits.push(i)
    i++
  }
  console.log(label, 'playtime hits', hits.slice(0, 5))
}
