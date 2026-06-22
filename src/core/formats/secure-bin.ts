import { ByteBuffer } from '@/core/binary/ByteBuffer'
import {
  detectEncryptionState,
  encryptSecureBin,
  looksLikeDecryptedSave,
} from '@/core/crypto/patapon3-crypto'
import {
  decryptSecureBinAuto,
  SIZE_P3HASH_CLASS,
  type DecryptLayers,
} from '@/core/crypto/decrypt-pipeline'
import { validateDecryptedSaveStructure } from '@/core/validation/save-structure'
import type { P3HashModule } from '@/core/crypto/p3hash'
import type { ParsedParamSfo } from '@/core/formats/param-sfo'
import { SECURE_BIN_SIZES } from '@/core/constants'
import {
  MalformedFileError,
  UnsupportedEncryptionError,
} from '@/core/validation/errors'

export type SecureBinSizeClass = 178848 | 178864

export type SecureBinState = {
  originalRaw: Uint8Array
  workingDecrypted: ByteBuffer
  wasEncrypted: boolean
  wasP3HashEncrypted: boolean
  decryptionLayers: DecryptLayers
  encryptionState: 'encrypted' | 'decrypted' | 'unknown'
  sizeClass: SecureBinSizeClass
  /** 16-byte PSP footer for 178,864-byte exports (empty otherwise). */
  footer: Uint8Array
  /** Header offset when magic is not at 0 (usually 0). */
  offsetBias: number
  dirty: boolean
}

export function isKnownSecureSize(size: number): size is SecureBinSizeClass {
  return (SECURE_BIN_SIZES as readonly number[]).includes(size)
}

export function loadSecureBin(buffer: ArrayBuffer): SecureBinState {
  return loadSecureBinWithP3Hash(buffer, null)
}

/** Load SECURE.BIN; pass a WASM P3Hash module to unlock 178,864-byte saves. */
export function loadSecureBinWithP3Hash(
  buffer: ArrayBuffer,
  p3hash: P3HashModule | null,
  param?: ParsedParamSfo,
): SecureBinState {
  const raw = new Uint8Array(buffer)
  if (!isKnownSecureSize(raw.byteLength)) {
    throw new MalformedFileError(
      `Unexpected SECURE.BIN size ${raw.byteLength}. Expected ${SECURE_BIN_SIZES.join(' or ')} bytes.`,
    )
  }

  const encryptionState = detectEncryptionState(raw)
  if (encryptionState === 'decrypted' && validateDecryptedSaveStructure(raw, param)) {
    return buildState(
      raw,
      raw.slice(0, raw.byteLength === SIZE_P3HASH_CLASS ? 178848 : raw.byteLength),
      'none',
      false,
      'decrypted',
      new Uint8Array(0),
      0,
      param,
    )
  }

  const result = decryptSecureBinAuto(raw, { p3hash, param })
  if (!result.ok) {
    if (result.reason === 'wasm_required') {
      throw new UnsupportedEncryptionError(result.message)
    }
    if (result.reason === 'invalid_size') {
      throw new MalformedFileError(result.message)
    }
    throw new UnsupportedEncryptionError(
      `${result.message} Use PPSSPP unencrypted export or Apollo Save Tool.`,
    )
  }

  return buildState(
    raw,
    result.decrypted,
    result.layers,
    result.wasP3HashEncrypted,
    result.wasEncrypted ? 'encrypted' : 'decrypted',
    result.footer,
    result.offsetBias,
    param,
  )
}

function buildState(
  raw: Uint8Array,
  decrypted: Uint8Array,
  decryptionLayers: DecryptLayers,
  wasP3HashEncrypted: boolean,
  encryptionState: SecureBinState['encryptionState'],
  footer: Uint8Array,
  offsetBias: number,
  param?: ParsedParamSfo,
): SecureBinState {
  if (!validateDecryptedSaveStructure(decrypted, param, offsetBias)) {
    throw new UnsupportedEncryptionError('Decrypted data failed structure validation.')
  }
  return {
    originalRaw: raw.slice(),
    workingDecrypted: new ByteBuffer(decrypted),
    wasEncrypted: decryptionLayers !== 'none',
    wasP3HashEncrypted,
    decryptionLayers,
    encryptionState,
    sizeClass: raw.byteLength as SecureBinSizeClass,
    footer: footer.slice(),
    offsetBias,
    dirty: false,
  }
}

function packPlaintextForExport(state: SecureBinState): Uint8Array {
  const body = new Uint8Array(state.workingDecrypted.buffer)
  if (state.sizeClass !== SIZE_P3HASH_CLASS) {
    return body
  }
  const full = new Uint8Array(SIZE_P3HASH_CLASS)
  full.set(body, 0)
  if (state.footer.byteLength === 16) {
    full.set(state.footer, 178848)
  } else {
    full.set(state.originalRaw.subarray(178848), 178848)
  }
  return full
}

export function exportSecureBin(
  state: SecureBinState,
  options: { reEncrypt: boolean },
  p3hash?: P3HashModule | null,
): Uint8Array {
  const plain = packPlaintextForExport(state)
  if (!options.reEncrypt) {
    if (state.wasEncrypted) {
      throw new MalformedFileError('Enable re-encrypt for PSP-ready encrypted SECURE.BIN')
    }
    return plain
  }
  let out = plain
  if (state.wasP3HashEncrypted) {
    if (!p3hash) {
      throw new MalformedFileError(
        'P3Hash WASM module required to re-encrypt this save. Run npm run build:p3hash-wasm.',
      )
    }
    out = p3hash.encryptBuffer(plain)
  }
  return encryptSecureBin(out)
}

export { looksLikeDecryptedSave }
