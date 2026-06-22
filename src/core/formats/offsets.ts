/**
 * Verified SECURE.BIN field offsets (UCES01421, 178848-byte class).
 * Sources: sample-diff DATA03↔DATA04 + PARAM.SFO correlation.
 * See docs/offsets.md for evidence.
 */
export const SAVE_OFFSETS = {
  /** Header copy of playtime in seconds. */
  playtimeHeader: 0x14,
  /** Hero name, UTF-16LE, 32 bytes (16 chars). */
  heroName: 0xf1c8,
  /** Active class ID (u32). */
  classId: 0xf280,
  /** Active class level (u32). */
  classLevel: 0xf294,
  /** Playtime in seconds (u32). */
  playtime: 0xf504,
  kaching: null as number | null,
  jewels: null as number | null,
  timesSaved: null as number | null,
  hideoutClock: null as number | null,
  blacksmithLevel: null as number | null,
} as const

export const HERO_NAME_BYTE_LENGTH = 32
