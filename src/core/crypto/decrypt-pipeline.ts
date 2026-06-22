import { SECURE_BIN_SIZES } from '@/core/constants'
import {
  decryptSecureBin,
} from '@/core/crypto/patapon3-crypto'
import type { P3HashModule } from '@/core/crypto/p3hash'
import type { ParsedParamSfo } from '@/core/formats/param-sfo'
import {
  findSaveMagicOffset,
  validateDecryptedSaveStructure,
} from '@/core/validation/save-structure'

export const SIZE_CAMELLIA_ONLY = 178848 as const
export const SIZE_P3HASH_CLASS = 178864 as const
export const P3HASH_FOOTER_BYTES = 16 as const

export type DecryptLayers = 'none' | 'camellia' | 'p3hash_camellia'

export type DecryptFailureReason =
  | 'invalid_size'
  | 'wasm_required'
  | 'decrypt_failed'
  | 'validation_failed'

export type DecryptSuccess = {
  ok: true
  /** Normalized 178,848-byte working payload (footer stripped for 178,864 class). */
  decrypted: Uint8Array
  wasEncrypted: boolean
  layers: DecryptLayers
  wasP3HashEncrypted: boolean
  /** 16-byte on-disk footer preserved for 178,864 export (empty when absent). */
  footer: Uint8Array
  /** Byte offset where save header magic aligns (usually 0). */
  offsetBias: number
}

export type DecryptFailure = {
  ok: false
  reason: DecryptFailureReason
  message: string
}

export type DecryptResult = DecryptSuccess | DecryptFailure

/** @deprecated Use validateDecryptedSaveStructure from save-structure.ts */
export const validateDecryptedSave = validateDecryptedSaveStructure

export function splitP3HashClassRaw(raw: Uint8Array): {
  body: Uint8Array
  footer: Uint8Array
} {
  return {
    body: raw.subarray(0, raw.byteLength - P3HASH_FOOTER_BYTES),
    footer: raw.subarray(raw.byteLength - P3HASH_FOOTER_BYTES),
  }
}

export function normalizeWorkingPayload(
  decrypted: Uint8Array,
  offsetBias: number,
): Uint8Array {
  if (decrypted.byteLength === SIZE_CAMELLIA_ONLY) {
    return decrypted.slice()
  }
  if (decrypted.byteLength === SIZE_P3HASH_CLASS) {
    return decrypted.slice(offsetBias, offsetBias + SIZE_CAMELLIA_ONLY)
  }
  return decrypted.slice()
}

export function decryptionLayersLabel(layers: DecryptLayers): string {
  switch (layers) {
    case 'none':
      return 'Already unencrypted'
    case 'camellia':
      return 'Decrypted (Camellia)'
    case 'p3hash_camellia':
      return 'Decrypted (P3Hash + Camellia)'
  }
}

function success(
  decrypted: Uint8Array,
  layers: DecryptLayers,
  wasP3Hash: boolean,
  footer: Uint8Array,
  offsetBias: number,
): DecryptSuccess {
  const magicOff = findSaveMagicOffset(decrypted) ?? offsetBias
  return {
    ok: true,
    decrypted: normalizeWorkingPayload(decrypted, magicOff),
    wasEncrypted: layers !== 'none',
    layers,
    wasP3HashEncrypted: wasP3Hash,
    footer,
    offsetBias: magicOff,
  }
}

function tryCandidates(
  candidates: Array<{ run: () => Uint8Array; layers: DecryptLayers; wasP3Hash: boolean }>,
  param: ParsedParamSfo | undefined,
  footer: Uint8Array,
): DecryptSuccess | null {
  for (const { run, layers, wasP3Hash } of candidates) {
    try {
      const dec = run()
      if (validateDecryptedSaveStructure(dec, param)) {
        const magicOff = findSaveMagicOffset(dec) ?? 0
        return success(dec, layers, wasP3Hash, footer, magicOff)
      }
    } catch {
      /* next */
    }
  }
  return null
}

function buildCamelliaCandidates(
  raw: Uint8Array,
  p3hash: P3HashModule | null,
): Array<{ run: () => Uint8Array; layers: DecryptLayers; wasP3Hash: boolean }> {
  const rawCopy = raw.slice()
  const candidates: Array<{
    run: () => Uint8Array
    layers: DecryptLayers
    wasP3Hash: boolean
  }> = [{ run: () => decryptSecureBin(rawCopy), layers: 'camellia', wasP3Hash: false }]

  if (p3hash) {
    candidates.push(
      {
        run: () => p3hash.decryptBuffer(decryptSecureBin(rawCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
      {
        run: () => decryptSecureBin(p3hash.decryptBuffer(rawCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
    )
  }

  return candidates
}

function buildP3HashClassCandidates(
  raw: Uint8Array,
  p3hash: P3HashModule | null,
): Array<{ run: () => Uint8Array; layers: DecryptLayers; wasP3Hash: boolean }> {
  const { body } = splitP3HashClassRaw(raw)
  const bodyCopy = body.slice()
  const rawCopy = raw.slice()
  const candidates: Array<{
    run: () => Uint8Array
    layers: DecryptLayers
    wasP3Hash: boolean
  }> = []

  if (p3hash) {
    candidates.push(
      {
        run: () => p3hash.decryptBuffer(decryptSecureBin(bodyCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
      {
        run: () => p3hash.decryptBuffer(decryptSecureBin(rawCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
      {
        run: () => decryptSecureBin(p3hash.decryptBuffer(bodyCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
      {
        run: () => decryptSecureBin(p3hash.decryptBuffer(rawCopy)),
        layers: 'p3hash_camellia',
        wasP3Hash: true,
      },
    )
  }

  candidates.push(
    { run: () => decryptSecureBin(bodyCopy), layers: 'camellia', wasP3Hash: false },
    { run: () => decryptSecureBin(rawCopy), layers: 'camellia', wasP3Hash: false },
  )

  return candidates
}

/**
 * Auto-decrypt SECURE.BIN on import.
 * Tries Camellia and (when available) P3Hash+Camellia in several orders/size splits.
 */
export function decryptSecureBinAuto(
  raw: Uint8Array,
  opts: { p3hash: P3HashModule | null; param?: ParsedParamSfo },
): DecryptResult {
  if (!(SECURE_BIN_SIZES as readonly number[]).includes(raw.byteLength)) {
    return {
      ok: false,
      reason: 'invalid_size',
      message: `Unexpected SECURE.BIN size ${raw.byteLength}. Expected ${SECURE_BIN_SIZES.join(' or ')} bytes.`,
    }
  }

  if (validateDecryptedSaveStructure(raw, opts.param)) {
    return success(raw.slice(), 'none', false, new Uint8Array(0), 0)
  }

  const candidates =
    raw.byteLength === SIZE_CAMELLIA_ONLY
      ? buildCamelliaCandidates(raw, opts.p3hash)
      : buildP3HashClassCandidates(raw, opts.p3hash)

  const footer =
    raw.byteLength === SIZE_P3HASH_CLASS
      ? splitP3HashClassRaw(raw).footer.slice()
      : new Uint8Array(0)

  const hit = tryCandidates(candidates, opts.param, footer)
  if (hit) return hit

  if (raw.byteLength === SIZE_P3HASH_CLASS && !opts.p3hash) {
    return {
      ok: false,
      reason: 'wasm_required',
      message:
        'This 178,864-byte save could not be decrypted with Camellia alone. Build P3Hash WASM (`npm run build:p3hash-wasm`) and refresh.',
    }
  }

  return {
    ok: false,
    reason: 'decrypt_failed',
    message:
      'Could not decrypt SECURE.BIN. The file may be corrupt, use an unsupported encryption variant, or be from another region.',
  }
}
