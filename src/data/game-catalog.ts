/**
 * Uberhero class names from p3save `unitnamemsg.msg`.
 * IDs 2/3 swapped vs file order (Yumiyacha=2, Taterazay=3) per sample validation.
 */
const UBERHERO_MSG_ORDER = [
  'Yarida',
  'Taterazay',
  'Yumiyacha',
  'Kibadda',
  'Toripon',
  'Dekapon',
  'Megapon',
  'Mahopon',
  'Destrobo',
  'Chakapon',
  'Charipon',
  'Piekron',
  'Wooyari',
  'Pyokorider',
  'Cannassault',
  'Charibasa',
  'Guardira',
  'Tondenga',
  'Myamsar',
  'Bowmunk',
  'Grenburr',
  'Alosson',
  'Wondabarappa',
  'Jamsch',
  'Oohoroc',
  'Pingrek',
  'Cannogabang',
] as const

const DARK_HERO_MSG_ORDER = [
  'Ravenous',
  'Sonarchy',
  'Ragewolf',
  'Naughtyfins',
  'Slogturtle',
  'Covet-hiss',
  'Buzzcrave',
] as const

function uberMsgIndexToId(index: number): number {
  if (index === 1) return 3
  if (index === 2) return 2
  return index + 1
}

function buildClassMap(): Record<number, string> {
  const map: Record<number, string> = {}
  UBERHERO_MSG_ORDER.forEach((name, index) => {
    map[uberMsgIndexToId(index)] = name
  })
  DARK_HERO_MSG_ORDER.forEach((name, index) => {
    map[28 + index] = name
  })
  return map
}

export const CLASS_NAMES: Record<number, string> = buildClassMap()

export const CLASS_OPTIONS = Object.entries(CLASS_NAMES)
  .map(([id, name]) => ({ id: Number(id), name }))
  .sort((a, b) => a.id - b.id)

export function classNameForId(id: number): string {
  return CLASS_NAMES[id] ?? `Unknown (${id})`
}
