import { ByteBuffer } from '@/core/binary/ByteBuffer'
import { HERO_NAME_BYTE_LENGTH, SAVE_OFFSETS } from '@/core/formats/offsets'
import { formatPlayTime } from '@/core/formats/param-sfo'

export type GeneralSaveData = {
  heroName: string
  classId: number
  classLevel: number
  playtimeSeconds: number
  playtimeFormatted: string
}

export function readGeneralSave(buf: ByteBuffer, offsetBias = 0): GeneralSaveData {
  const playtimeSeconds = buf.u32(SAVE_OFFSETS.playtime + offsetBias)
  return {
    heroName: buf.readUtf16Le(SAVE_OFFSETS.heroName + offsetBias, HERO_NAME_BYTE_LENGTH),
    classId: buf.u32(SAVE_OFFSETS.classId + offsetBias),
    classLevel: buf.u32(SAVE_OFFSETS.classLevel + offsetBias),
    playtimeSeconds,
    playtimeFormatted: formatPlayTime(playtimeSeconds),
  }
}

export function writeGeneralSave(
  buf: ByteBuffer,
  data: Partial<GeneralSaveData>,
  offsetBias = 0,
): void {
  if (data.heroName !== undefined) {
    buf.writeUtf16Le(
      SAVE_OFFSETS.heroName + offsetBias,
      HERO_NAME_BYTE_LENGTH,
      data.heroName,
    )
  }
  if (data.classId !== undefined) buf.setU32(SAVE_OFFSETS.classId + offsetBias, data.classId)
  if (data.classLevel !== undefined) {
    buf.setU32(SAVE_OFFSETS.classLevel + offsetBias, data.classLevel)
  }
  if (data.playtimeSeconds !== undefined) {
    buf.setU32(SAVE_OFFSETS.playtime + offsetBias, data.playtimeSeconds)
    buf.setU32(SAVE_OFFSETS.playtimeHeader + offsetBias, data.playtimeSeconds)
  }
}
