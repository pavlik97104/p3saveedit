export type EditorTab =
  | 'general'
  | 'hideout'
  | 'items'
  | 'team'
  | 'flags'
  | 'system'

export type FieldType = 'u8' | 'u16' | 'u32' | 'string' | 'bool' | 'bitflag'

export type FieldSource = 'p3save-port' | 'sample-diff' | 'both' | null

export type SaveFieldDef = {
  id: string
  label: string
  tab: EditorTab
  offset: number | null
  type: FieldType
  max?: number
  verified: boolean
  source: FieldSource
  description?: string
}

export const SAVE_FIELD_REGISTRY: SaveFieldDef[] = [
  {
    id: 'heroName',
    label: 'Hero Name',
    tab: 'general',
    offset: 0xf1c8,
    type: 'string',
    verified: true,
    source: 'both',
    description: 'UTF-16LE, 32 bytes. DATA03↔DATA04 diff.',
  },
  {
    id: 'classId',
    label: 'Class ID',
    tab: 'general',
    offset: 0xf280,
    type: 'u32',
    verified: true,
    source: 'sample-diff',
    description: 'Active class identifier.',
  },
  {
    id: 'classLevel',
    label: 'Class Level',
    tab: 'general',
    offset: 0xf294,
    type: 'u32',
    max: 40,
    verified: true,
    source: 'both',
    description: 'Active class level (PARAM Class: line).',
  },
  {
    id: 'playtime',
    label: 'Play Time (seconds)',
    tab: 'general',
    offset: 0xf504,
    type: 'u32',
    verified: true,
    source: 'both',
    description: 'Canonical playtime field.',
  },
  {
    id: 'playtimeHeader',
    label: 'Play Time (header copy)',
    tab: 'system',
    offset: 0x14,
    type: 'u32',
    verified: true,
    source: 'sample-diff',
    description: 'Duplicate playtime at header.',
  },
  {
    id: 'kamiName',
    label: 'Kami Name',
    tab: 'general',
    offset: null,
    type: 'string',
    verified: false,
    source: null,
  },
  {
    id: 'kaching',
    label: 'Ka-ching',
    tab: 'general',
    offset: null,
    type: 'u32',
    max: 999_999_999,
    verified: false,
    source: null,
  },
  {
    id: 'jewels',
    label: 'Jewels',
    tab: 'general',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'timesSaved',
    label: 'Times Saved',
    tab: 'general',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'haircut',
    label: 'Haircut',
    tab: 'general',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'hideoutType',
    label: 'Hideout Type',
    tab: 'hideout',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'hideoutClock',
    label: 'Hideout Clock',
    tab: 'hideout',
    offset: null,
    type: 'u32',
    max: 5000,
    verified: false,
    source: null,
  },
  {
    id: 'blacksmithLevel',
    label: 'Blacksmith Level',
    tab: 'hideout',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'vaultItems',
    label: 'Vault Items',
    tab: 'items',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'armoryLevels',
    label: 'Armoury Item Levels',
    tab: 'items',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'uberheroes',
    label: 'Uberheroes',
    tab: 'team',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'trifecta',
    label: 'Trifecta',
    tab: 'team',
    offset: null,
    type: 'u32',
    verified: false,
    source: null,
  },
  {
    id: 'storyFlags',
    label: 'Story Milestones',
    tab: 'flags',
    offset: null,
    type: 'bitflag',
    verified: false,
    source: null,
  },
  {
    id: 'multiplayerFlags',
    label: 'Multiplayer Unlocks',
    tab: 'flags',
    offset: null,
    type: 'bitflag',
    verified: false,
    source: null,
  },
]

export function fieldsForTab(tab: EditorTab): SaveFieldDef[] {
  return SAVE_FIELD_REGISTRY.filter((f) => f.tab === tab)
}

export function verifiedFields(): SaveFieldDef[] {
  return SAVE_FIELD_REGISTRY.filter((f) => f.verified && f.offset !== null)
}
