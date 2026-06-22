import { useState } from 'react'
import { Download } from 'lucide-react'
import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'

export function ExportPanel() {
  const loaded = useSaveEditorStore((s) => s.loaded)
  const exportSave = useSaveEditorStore((s) => s.exportSave)
  const [reEncrypt, setReEncrypt] = useState(true)

  if (!loaded) return null

  const download = () => {
    try {
      const blob = exportSave(reEncrypt)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'SECURE.BIN'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Export failed')
    }
  }

  return (
    <div className="mt-8 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
      <h3 className="flex items-center gap-2 font-semibold">
        <Download className="h-5 w-5 text-amber-400" />
        Export
      </h3>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={reEncrypt}
          onChange={(e) => setReEncrypt(e.target.checked)}
        />
        Re-encrypt SECURE.BIN for PSP (Camellia{loaded.secure.wasP3HashEncrypted ? ' + P3Hash' : ''})
      </label>
      <p className="mt-2 text-xs text-slate-500">
        Output size preserved: {loaded.secure.sizeClass} bytes. Replace SECURE.BIN in your save
        folder under PSP/SAVEDATA/.
      </p>
      <button
        type="button"
        onClick={download}
        className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-amber-400"
      >
        Download SECURE.BIN
      </button>
    </div>
  )
}
