import { CAMELLIA } from 'encryption-for-node'
import { CAMELLIA_BLOCK_SIZE, PATAPON3_CAMELLIA_KEY } from '@/core/constants'
import { looksLikeDecryptedSaveAt } from '@/core/validation/save-structure'
import { InvalidBlockSizeError } from '@/core/validation/errors'

const keyBytes = new TextEncoder().encode(PATAPON3_CAMELLIA_KEY)

function createCipher(): CAMELLIA {
  const cipher = new CAMELLIA()
  cipher.set_key(keyBytes)
  return cipher
}

/**
 * Patapon 3 uses Camellia-256 ECB with a 32-byte ASCII key (Apollo / p3save key.bin).
 * Uses a pure-JS Camellia implementation so decryption works in the browser (Node's
 * crypto / browserify-cipher do not expose Camellia in bundled client builds).
 */
export function decryptSecureBin(encrypted: Uint8Array): Uint8Array {
  if (encrypted.byteLength % CAMELLIA_BLOCK_SIZE !== 0) {
    throw new InvalidBlockSizeError(encrypted.byteLength)
  }
  const cipher = createCipher()
  return Uint8Array.from(cipher.decrypt(encrypted, false))
}

export function encryptSecureBin(decrypted: Uint8Array): Uint8Array {
  if (decrypted.byteLength % CAMELLIA_BLOCK_SIZE !== 0) {
    throw new InvalidBlockSizeError(decrypted.byteLength)
  }
  const cipher = createCipher()
  return Uint8Array.from(cipher.encrypt(decrypted, 0))
}

export function looksLikeDecryptedSave(data: Uint8Array): boolean {
  return looksLikeDecryptedSaveAt(data, 0)
}

export function detectEncryptionState(raw: Uint8Array): 'encrypted' | 'decrypted' | 'unknown' {
  if (looksLikeDecryptedSave(raw)) return 'decrypted'
  try {
    const trial = decryptSecureBin(raw)
    if (looksLikeDecryptedSave(trial)) return 'encrypted'
  } catch {
    return 'unknown'
  }
  return 'unknown'
}
