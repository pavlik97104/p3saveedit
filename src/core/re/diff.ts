import { diffBuffers } from '@/core/binary/ByteBuffer'

export type DiffRange = { start: number; end: number; length: number }

export function summarizeDiff(a: Uint8Array, b: Uint8Array): DiffRange[] {
  return diffBuffers(a, b).map((r) => ({
    ...r,
    length: r.end - r.start,
  }))
}
