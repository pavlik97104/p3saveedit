import { readFileSync, writeFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa')
const p3h = join(root, 'research/p3s-extract/res/ext/p3h.exe')
const tmp = join(root, 'research/p3s-extract')
const rawPath = join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN')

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

function p3hDec(input, output) {
  execFileSync(p3h, [input, output, 'd'])
  return readFileSync(output)
}

function looks(d) {
  const pt = d.readUInt32LE(0x14)
  const name = d.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  return {
    head: [...d.slice(0, 4)],
    pt,
    name,
    ok: pt > 0 && pt < 9_999_999 && (d[0] === 0xdb || d.readUInt32LE(0xf504) === pt),
  }
}

const raw = readFileSync(rawPath)

const tests = []

tests.push(['cam only', cam(raw)])

const p3hFull = p3hDec(rawPath, join(tmp, 'DATA01_p3h.bin'))
tests.push(['p3h only', p3hFull])
tests.push(['p3h then cam', cam(p3hFull)])
tests.push(['p3h then cam tail', Buffer.concat([p3hFull.subarray(0, 16), cam(p3hFull.subarray(16))])])

const camFull = cam(raw)
writeFileSync(join(tmp, 'cam_full.bin'), camFull)
tests.push(['cam then p3h', p3hDec(join(tmp, 'cam_full.bin'), join(tmp, 'cam_p3h.bin'))])
tests.push(['cam tail only (skip 16)', cam(raw.subarray(16))])

for (const [label, data] of tests) {
  const r = looks(data)
  console.log(label, r.ok ? 'OK' : 'fail', JSON.stringify(r))
}
