/** PSP Patapon 3 EU title identifier. */
export const EU_TITLE_ID = 'UCES01421' as const

/** Public GitHub repo URL (override via VITE_GITHUB_REPO_URL at build time). */
export const GITHUB_REPO_URL =
  import.meta.env?.VITE_GITHUB_REPO_URL ?? 'https://github.com/YOUR_USERNAME/p3saveedit'

/** Known SECURE.BIN payload sizes (bytes). */
export const SECURE_BIN_SIZES = [178848, 178864] as const

/** Camellia-ECB key used by Apollo / p3save key.bin */
export const PATAPON3_CAMELLIA_KEY = 'SVsyE56pniSRS9dIPTiE8ApDaUnN0AEa'

export const CAMELLIA_BLOCK_SIZE = 16

/** Max hero display name length (UTF-16 code units). */
export const HERO_NAME_MAX_CHARS = 16

/** Max ka-ching per debug menu reference. */
export const KACHING_MAX = 999_999_999

/** Max playtime in seconds (u32; long-running saves can exceed 10k hours). */
export const PLAYTIME_SECONDS_MAX = 999_999_999

/** Patapon 3 SECURE.BIN header magic (little-endian u32 0x000407DB). */
export const SAVE_MAGIC = [0xdb, 0x07, 0x04, 0x00] as const

/** Hideout clock max from game spec. */
export const HIDEOUT_CLOCK_MAX = 5000
