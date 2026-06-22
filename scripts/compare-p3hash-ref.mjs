import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decryptP3Hash, encryptP3Hash } from '../src/core/crypto/p3hash-generated.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cipher = readFileSync(join(root, 'research/p3s-extract/block0.bin'))
const plain = readFileSync(join(root, 'research/p3s-extract/block0_out.bin'))

const dec = decryptP3Hash(new Uint8Array(cipher))
const enc = encryptP3Hash(dec)
const encPlain = encryptP3Hash(new Uint8Array(plain))

console.log('dec match', Buffer.from(dec).equals(plain))
console.log('enc(dec(cipher)) match', Buffer.from(enc).equals(cipher))
console.log('enc(plain) match cipher', Buffer.from(encPlain).equals(cipher))

