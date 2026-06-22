import { MalformedFileError } from '@/core/validation/errors'

/**
 * Growable little-endian byte buffer for SECURE.BIN editing.
 * All multi-byte reads/writes use PSP little-endian layout.
 */
export class ByteBuffer {
  private view: DataView
  private _bytes: Uint8Array

  constructor(source: ArrayBuffer | Uint8Array) {
    this._bytes =
      source instanceof Uint8Array ? new Uint8Array(source) : new Uint8Array(source)
    this.view = new DataView(this._bytes.buffer, this._bytes.byteOffset, this._bytes.byteLength)
  }

  get byteLength(): number {
    return this._bytes.byteLength
  }

  get buffer(): ArrayBuffer {
    return this._bytes.buffer.slice(
      this._bytes.byteOffset,
      this._bytes.byteOffset + this._bytes.byteLength,
    ) as ArrayBuffer
  }

  slice(): ByteBuffer {
    return new ByteBuffer(this._bytes.slice())
  }

  u8(offset: number): number {
    this.assertBounds(offset, 1)
    return this.view.getUint8(offset)
  }

  u16(offset: number): number {
    this.assertBounds(offset, 2)
    return this.view.getUint16(offset, true)
  }

  u32(offset: number): number {
    this.assertBounds(offset, 4)
    return this.view.getUint32(offset, true)
  }

  setU8(offset: number, value: number): void {
    this.assertBounds(offset, 1)
    this.view.setUint8(offset, value)
  }

  setU16(offset: number, value: number): void {
    this.assertBounds(offset, 2)
    this.view.setUint16(offset, value, true)
  }

  setU32(offset: number, value: number): void {
    this.assertBounds(offset, 4)
    this.view.setUint32(offset, value, true)
  }

  /** Read UTF-16LE fixed field; stops at first null code unit. */
  readUtf16Le(offset: number, byteLength: number): string {
    this.assertBounds(offset, byteLength)
    const bytes = this._bytes.subarray(offset, offset + byteLength)
    let end = bytes.length
    for (let i = 0; i < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) {
        end = i
        break
      }
    }
    return new TextDecoder('utf-16le').decode(bytes.subarray(0, end))
  }

  /** Write UTF-16LE into fixed-width field, zero-padded. */
  writeUtf16Le(offset: number, byteLength: number, value: string): void {
    this.assertBounds(offset, byteLength)
    const strBytes = encodeUtf16Le(value)
    if (strBytes.length > byteLength) {
      throw new MalformedFileError(`String exceeds field size (${byteLength} bytes)`)
    }
    const field = new Uint8Array(byteLength)
    field.set(strBytes)
    this._bytes.set(field, offset)
  }

  bytesAt(offset: number, length: number): Uint8Array {
    this.assertBounds(offset, length)
    return this._bytes.slice(offset, offset + length)
  }

  private assertBounds(offset: number, size: number): void {
    if (offset < 0 || offset + size > this._bytes.byteLength) {
      throw new MalformedFileError(
        `Read/write at 0x${offset.toString(16)} (+${size}) out of bounds (len=${this._bytes.byteLength})`,
      )
    }
  }
}

function encodeUtf16Le(value: string): Uint8Array {
  const out: number[] = []
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    out.push(code & 0xff, (code >> 8) & 0xff)
  }
  return Uint8Array.from(out)
}

export function diffBuffers(a: Uint8Array, b: Uint8Array): Array<{ start: number; end: number }> {
  const len = Math.min(a.length, b.length)
  const ranges: Array<{ start: number; end: number }> = []
  let start: number | null = null
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) {
      if (start === null) start = i
    } else if (start !== null) {
      ranges.push({ start, end: i })
      start = null
    }
  }
  if (start !== null) ranges.push({ start, end: len })
  return ranges
}
