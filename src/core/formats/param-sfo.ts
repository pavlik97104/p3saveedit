import { MalformedFileError } from '@/core/validation/errors'

export type ParamSfoEntry = {
  key: string
  format: number
  value: string | number
}

export type SavePreview = {
  heroName?: string
  classLine?: string
  playTime?: string
  lastQuest?: string
  saveTitle?: string
}

export type ParsedParamSfo = {
  titleId?: string
  saveDirectory?: string
  saveTitle?: string
  category?: string
  detailRaw?: string
  preview: SavePreview
  entries: ParamSfoEntry[]
}

const PSF_MAGIC = '\x00PSF'
const PSF_FORMAT_UTF8 = 4
const PSF_FORMAT_UTF8_SPECIAL = 516
const PSF_FORMAT_UINT32 = 1028

export function parseParamSfo(buffer: ArrayBuffer): ParsedParamSfo {
  const bytes = new Uint8Array(buffer)
  const magic = new TextDecoder('ascii').decode(bytes.subarray(0, 4))
  if (magic !== PSF_MAGIC) {
    throw new MalformedFileError(`Invalid PARAM.SFO magic: ${JSON.stringify(magic)}`)
  }

  const view = new DataView(buffer)
  const keyTableStart = view.getUint32(8, true)
  const dataTableStart = view.getUint32(12, true)
  const tablesEntries = view.getUint32(16, true)

  const entries: ParamSfoEntry[] = []

  for (let i = 0; i < tablesEntries; i++) {
    const entryOffset = 0x14 + i * 16
    const keyOffset = view.getUint16(entryOffset, true)
    const format = view.getUint16(entryOffset + 2, true)
    const dataLength = view.getUint32(entryOffset + 4, true)
    const dataMaxLength = view.getUint32(entryOffset + 8, true)
    const dataOffset = view.getUint32(entryOffset + 12, true)

    const key = readCString(bytes, keyTableStart + keyOffset, 256)
    const valueOffset = dataTableStart + dataOffset
    let value: string | number

    if (format === PSF_FORMAT_UTF8 || format === PSF_FORMAT_UTF8_SPECIAL) {
      value = readCString(bytes, valueOffset, dataMaxLength || dataLength)
    } else if (format === PSF_FORMAT_UINT32) {
      value = view.getUint32(valueOffset, true)
    } else {
      value = readCString(bytes, valueOffset, dataMaxLength || dataLength)
    }

    entries.push({ key, format, value })
  }

  const byKey = Object.fromEntries(entries.map((e) => [e.key, e.value]))
  const detailRaw = typeof byKey.SAVEDATA_DETAIL === 'string' ? byKey.SAVEDATA_DETAIL : undefined
  const saveDirectory =
    typeof byKey.SAVEDATA_DIRECTORY === 'string' ? byKey.SAVEDATA_DIRECTORY : undefined

  const titleId =
    typeof byKey.TITLE_ID === 'string'
      ? byKey.TITLE_ID
      : inferTitleIdFromDirectory(saveDirectory)

  return {
    titleId,
    saveDirectory,
    saveTitle: typeof byKey.SAVEDATA_TITLE === 'string' ? byKey.SAVEDATA_TITLE : undefined,
    category: typeof byKey.CATEGORY === 'string' ? byKey.CATEGORY : undefined,
    detailRaw,
    preview: parseSavePreview(detailRaw, byKey.SAVEDATA_TITLE),
    entries,
  }
}

function inferTitleIdFromDirectory(directory?: string): string | undefined {
  if (!directory) return undefined
  const match = directory.match(/^(UC[A-Z]{2}\d{5})/)
  return match?.[1]
}

function readCString(bytes: Uint8Array, offset: number, maxLength: number): string {
  const end = Math.min(bytes.length, offset + maxLength)
  let stop = offset
  while (stop < end && bytes[stop] !== 0) stop++
  return new TextDecoder('utf-8').decode(bytes.subarray(offset, stop))
}

export function parseSavePreview(
  detailRaw?: string,
  saveTitle?: string | number,
): SavePreview {
  const preview: SavePreview = {}
  if (typeof saveTitle === 'string' && saveTitle.trim()) {
    preview.saveTitle = saveTitle.trim()
  }
  if (!detailRaw) return preview

  const hero = detailRaw.match(/Hero:\s*([^\n\r\x00]+)/)
  const cls = detailRaw.match(/Class:\s*([^\n\r\x00]+)/)
  const play = detailRaw.match(/Play time:\s*([^\n\r\x00]+)/)
  const quest = detailRaw.match(/Last quest:\s*([^\n\r\x00]+)/)

  if (hero) preview.heroName = hero[1].trim()
  if (cls) preview.classLine = cls[1].trim()
  if (play) preview.playTime = play[1].trim()
  if (quest) preview.lastQuest = quest[1].trim()

  return preview
}

export function formatPlayTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function parsePlayTimeString(value: string): number | null {
  const m = value.trim().match(/^(\d+):(\d{2}):(\d{2})$/)
  if (!m) return null
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}
