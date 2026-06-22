import { readFileSync, writeFileSync } from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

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

const { default: factory } = await import(pathToFileURL(join(root, 'public/p3hash.js')).href)
const wasm = await factory()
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

const raw = readFileSync(join(root, 'sample savefile/UCES01421_DATA01/SECURE.BIN'))
const afterCam = cam(raw)
const camP3hExe = p3hDecBuf(afterCam)
const camP3hWasm = wasmP3h(afterCam)

console.log('exe vs wasm cam->p3h', camP3hExe.equals(camP3hWasm))

function inspect(label, data) {
  const name = data.toString('utf16le', 0xf1c8, 0xf1e8).split('\0')[0]
  console.log(label, {
    magic: [...data.slice(0, 4)],
    pt14: data.readUInt32LE(0x14),
    ptF504: data.length >= 0xf508 ? data.readUInt32LE(0xf504) : null,
    hero: name,
    pavlik: data.indexOf(Buffer.from('PAVLIK', 'utf16le')),
  })
}

inspect('cam->p3h exe', camP3hExe)
inspect('cam->p3h wasm', camP3hWasm)

// Also try p3h->cam
const p3hCam = cam(p3hDecBuf(raw))
inspect('p3h->cam', p3hCam)
