import { EU_TITLE_ID } from '@/core/constants'
import { WrongRegionError } from '@/core/validation/errors'
import type { ParsedParamSfo } from '@/core/formats/param-sfo'

export function validateRegion(param: ParsedParamSfo, allowOverride = false): void {
  const titleId = param.titleId ?? inferTitleIdFromDirectory(param.saveDirectory)
  if (!titleId) return
  if (titleId !== EU_TITLE_ID && !allowOverride) {
    throw new WrongRegionError(
      `Expected TITLE_ID ${EU_TITLE_ID} (EU), got ${titleId}.`,
      titleId,
    )
  }
}

function inferTitleIdFromDirectory(directory?: string): string | undefined {
  if (!directory) return undefined
  const match = directory.match(/^(UC[A-Z]{2}\d{5})/)
  return match?.[1]
}
