import { createCipheriv, createDecipheriv } from 'node:crypto'
import { CAMELLIA } from 'encryption-for-node'

const key = Buffer.from('SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa', 'utf8')
const block = Buffer.alloc(16, 0x5a)

const nodeDec = createDecipheriv('camellia-256-ecb', key, null)
  .setAutoPadding(false)
  .update(
    createCipheriv('camellia-256-ecb', key, null)
      .setAutoPadding(false)
      .update(block),
  )

const c = new CAMELLIA()
c.set_key(key)
const libEnc = Buffer.from(c.encrypt(block, 0))
const libDec = Buffer.from(c.decrypt(libEnc, false))

const nodeEnc = createCipheriv('camellia-256-ecb', key, null)
  .setAutoPadding(false)
  .update(block)
const nodeDecFull = createDecipheriv('camellia-256-ecb', key, null)
  .setAutoPadding(false)
  .update(libEnc)

if (!libDec.equals(block)) {
  console.error('FAIL lib roundtrip')
  process.exit(1)
}
if (!Buffer.from(libDec).equals(nodeDec)) {
  console.error('FAIL lib vs node decrypt')
  process.exit(1)
}
if (!libEnc.equals(nodeEnc)) {
  console.error('FAIL lib vs node encrypt')
  process.exit(1)
}
if (!Buffer.from(libDec).equals(nodeDecFull)) {
  console.error('FAIL full block match')
  process.exit(1)
}

console.log('OK encryption-for-node Camellia matches Node crypto')
