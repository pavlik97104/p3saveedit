export type IntegrityProbe = {
  offset: number
  label: string
  value: number
  note: string
}

export function probeIntegrity(buffer: Uint8Array): IntegrityProbe[] {
  if (buffer.byteLength < 0x38) return []
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength)
  return [
    {
      offset: 0x0c,
      label: 'Header u32 @0x0C',
      value: view.getUint32(0x0c, true),
      note: 'Checksum algorithm unknown — not Invizimals-confirmed',
    },
    {
      offset: 0x30,
      label: 'Header u32 @0x30',
      value: view.getUint32(0x30, true),
      note: 'Ownership flag not confirmed for Patapon 3',
    },
    {
      offset: 0x34,
      label: 'Header u32 @0x34',
      value: view.getUint32(0x34, true),
      note: 'Probe only',
    },
  ]
}
