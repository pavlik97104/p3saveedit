import { ByteBuffer } from '@/core/binary/ByteBuffer'
import { readGeneralSave } from '@/core/binary/save-methods'
import { PLAYTIME_SECONDS_MAX, SAVE_MAGIC } from '@/core/constants'
import type { ParsedParamSfo } from '@/core/formats/param-sfo'
import { parsePlayTimeString } from '@/core/formats/param-sfo'
import { SAVE_OFFSETS } from '@/core/formats/offsets'

/** Seconds of slack when matching PARAM.SFO play time to SECURE.BIN (rounding / drift). */
export const PARAM_PLAYTIME_TOLERANCE_SEC = 10

export function isPlausiblePlaytime(seconds: number): boolean {
  return seconds > 0 && seconds <= PLAYTIME_SECONDS_MAX
}

export function hasSaveMagic(data: Uint8Array, offset = 0): boolean {
  return (
    data[offset] === SAVE_MAGIC[0] &&
    data[offset + 1] === SAVE_MAGIC[1] &&
    data[offset + 2] === SAVE_MAGIC[2] &&
    data[offset + 3] === SAVE_MAGIC[3]
  )
}

/** Scan for Patapon 3 save header magic (usually at offset 0). */
export function findSaveMagicOffset(data: Uint8Array, maxScan = 64): number | null {
  const limit = Math.min(maxScan, data.byteLength - 0x20)
  for (let off = 0; off <= limit; off++) {
    if (!hasSaveMagic(data, off)) continue
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
    const pt = view.getUint32(off + SAVE_OFFSETS.playtimeHeader, true)
    if (isPlausiblePlaytime(pt)) return off
  }
  return null
}

export function looksLikeDecryptedSaveAt(data: Uint8Array, offset = 0): boolean {
  if (data.byteLength < offset + 0x20) return false
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const playtimeHeader = view.getUint32(offset + SAVE_OFFSETS.playtimeHeader, true)
  const knownMagic = hasSaveMagic(data, offset)
  if (!isPlausiblePlaytime(playtimeHeader) && !knownMagic) return false
  if (data.byteLength >= offset + 0xf508) {
    const playtimeMain = view.getUint32(offset + SAVE_OFFSETS.playtime, true)
    if (knownMagic) return isPlausiblePlaytime(playtimeHeader) || isPlausiblePlaytime(playtimeMain)
    return (
      isPlausiblePlaytime(playtimeHeader) &&
      isPlausiblePlaytime(playtimeMain) &&
      playtimeHeader === playtimeMain
    )
  }
  return knownMagic && isPlausiblePlaytime(playtimeHeader)
}

function utf16LeBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length * 2)
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    out[i * 2] = c & 0xff
    out[i * 2 + 1] = c >> 8
  }
  return out
}

function findUtf16Needle(data: Uint8Array, text: string): number {
  const needle = utf16LeBytes(text)
  outer: for (let i = 0; i <= data.byteLength - needle.byteLength; i += 2) {
    for (let j = 0; j < needle.byteLength; j++) {
      if (data[i + j] !== needle[j]) continue outer
    }
    return i
  }
  return -1
}

function playtimeMatchesParam(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= PARAM_PLAYTIME_TOLERANCE_SEC
}

function validateWithParamPreview(data: Uint8Array, param: ParsedParamSfo): boolean {
  const hero = param.preview?.heroName?.trim()
  if (!hero) return false
  const heroOffset = findUtf16Needle(data, hero)
  if (heroOffset < 0) return false

  const bias = heroOffset - SAVE_OFFSETS.heroName
  try {
    const general = readGeneralSave(new ByteBuffer(data), bias)
    if (general.heroName.trim() !== hero) return false
    const expectedPt = param.preview.playTime
      ? parsePlayTimeString(param.preview.playTime)
      : null
    if (expectedPt != null) {
      const headerPt = new ByteBuffer(data).u32(SAVE_OFFSETS.playtimeHeader + bias)
      const matches =
        playtimeMatchesParam(general.playtimeSeconds, expectedPt) ||
        playtimeMatchesParam(headerPt, expectedPt)
      if (!matches) return false
    }
    if (general.classLevel < 1 || general.classLevel > 99) return false
    return true
  } catch {
    return false
  }
}

/**
 * Returns true when decrypted SECURE.BIN payload looks like a loadable Patapon 3 save.
 * Prefers PARAM.SFO preview when available; otherwise checks magic + general block fields.
 */
export function validateDecryptedSaveStructure(
  data: Uint8Array,
  param?: ParsedParamSfo,
  offsetBias = 0,
): boolean {
  if (param?.preview?.heroName && validateWithParamPreview(data, param)) {
    return true
  }

  const magicOff = findSaveMagicOffset(data)
  if (magicOff == null) return false

  const bias = offsetBias + magicOff
  if (!looksLikeDecryptedSaveAt(data, bias)) return false

  try {
    const general = readGeneralSave(new ByteBuffer(data), bias)
    if (!general.heroName.trim()) return false
    if (general.classId < 1 || general.classId > 99) return false
    if (general.classLevel < 1 || general.classLevel > 99) return false
    if (!isPlausiblePlaytime(general.playtimeSeconds)) return false
    return true
  } catch {
    return false
  }
}
