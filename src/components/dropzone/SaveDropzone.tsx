import { useCallback, useRef, useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { collectFilesFromDataTransfer } from '@/core/io/collect-files'
import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'

function P3HashStatusBadge() {
  const p3hash = useSaveEditorStore((s) => s.p3hash)
  const retryP3HashLoad = useSaveEditorStore((s) => s.retryP3HashLoad)

  if (p3hash.status === 'idle' || p3hash.status === 'loading') {
    return (
      <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading P3Hash module (DATA01/DATA02)…
      </p>
    )
  }

  if (p3hash.status === 'ready') {
    return (
      <p className="mt-3 text-xs text-emerald-400/90">
        P3Hash ready — encrypted DATA01/DATA02 saves supported
      </p>
    )
  }

  return (
    <div className="mt-3 text-xs text-slate-500">
      <p>
        P3Hash unavailable — DATA03/DATA04 (Camellia) still work.{' '}
        {p3hash.status === 'error' ? 'WASM failed to load.' : 'Build WASM for DATA01/DATA02.'}
      </p>
      {p3hash.error && (
        <p className="mt-1 text-slate-600" title={p3hash.error}>
          {p3hash.error.length > 120 ? `${p3hash.error.slice(0, 120)}…` : p3hash.error}
        </p>
      )}
      {p3hash.status === 'error' && (
        <button
          type="button"
          className="mt-2 text-amber-400 hover:text-amber-300"
          onClick={() => retryP3HashLoad()}
        >
          Retry P3Hash load
        </button>
      )}
    </div>
  )
}

export function SaveDropzone() {
  const inputRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLInputElement>(null)
  const loadFromFileList = useSaveEditorStore((s) => s.loadFromFileList)
  const [dragging, setDragging] = useState(false)

  const onFiles = useCallback(
    async (files: FileList | File[]) => {
      await loadFromFileList(files)
    },
    [loadFromFileList],
  )

  return (
    <div
      className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
        dragging ? 'border-amber-400 bg-amber-400/10' : 'border-slate-600 bg-slate-900/50'
      }`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        void collectFilesFromDataTransfer(e.dataTransfer).then(onFiles)
      }}
    >
      <Upload className="mx-auto mb-4 h-12 w-12 text-amber-400" />
      <h2 className="text-xl font-semibold">Drop Patapon 3 save files</h2>
      <p className="mt-2 text-sm text-slate-400">
        Drag a save folder (<code className="text-amber-200">UCES01421_DATA0x</code>) or individual{' '}
        <strong>SECURE.BIN</strong> + optional <strong>PARAM.SFO</strong>.
      </p>
      <p className="mt-1 text-xs text-slate-500">
        Encrypted saves are decrypted automatically on import (Camellia; P3Hash + Camellia for
        178,864-byte slots).
      </p>
      <P3HashStatusBadge />
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-amber-400"
          onClick={() => inputRef.current?.click()}
        >
          Select files
        </button>
        <button
          type="button"
          className="rounded-lg border border-slate-500 px-4 py-2 text-sm hover:bg-slate-800"
          onClick={() => folderRef.current?.click()}
        >
          Select folder
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        accept=".BIN,.bin,.SFO,.sfo,.PNG,.png"
        onChange={(e) => e.target.files && void onFiles(e.target.files)}
      />
      <input
        ref={folderRef}
        type="file"
        multiple
        className="hidden"
        // @ts-expect-error webkitdirectory
        webkitdirectory=""
        onChange={(e) => e.target.files && void onFiles(e.target.files)}
      />
    </div>
  )
}
