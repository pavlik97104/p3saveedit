import { useEffect } from 'react'
import { Header, Footer } from '@/components/layout/Header'
import { SaveDropzone } from '@/components/dropzone/SaveDropzone'
import { DashboardOverview } from '@/components/dashboard/DashboardOverview'
import { EditorTabs } from '@/components/editor/EditorTabs'
import { ExportPanel } from '@/components/export/ExportPanel'
import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'

export default function App() {
  const loaded = useSaveEditorStore((s) => s.loaded)
  const error = useSaveEditorStore((s) => s.error)
  const regionOverride = useSaveEditorStore((s) => s.regionOverride)
  const setRegionOverride = useSaveEditorStore((s) => s.setRegionOverride)
  const reset = useSaveEditorStore((s) => s.reset)
  const initP3Hash = useSaveEditorStore((s) => s.initP3Hash)
  const retryLastImport = useSaveEditorStore((s) => s.retryLastImport)
  const pendingFiles = useSaveEditorStore((s) => s.pendingFiles)

  useEffect(() => {
    initP3Hash()
  }, [initP3Hash])

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {!loaded && <SaveDropzone />}
        {error && (
          <div className="mt-4 rounded-lg border border-red-800 bg-red-950/50 p-4 text-sm text-red-200">
            {error}
            {error.includes('P3Hash') && pendingFiles && (
              <button
                type="button"
                className="mt-3 block rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-amber-400"
                onClick={() => void retryLastImport()}
              >
                Retry import
              </button>
            )}
            {error.includes('TITLE_ID') && (
              <label className="mt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={regionOverride}
                  onChange={(e) => setRegionOverride(e.target.checked)}
                />
                Allow non-EU TITLE_ID
              </label>
            )}
          </div>
        )}
        {loaded && (
          <>
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={reset}
                className="text-sm text-slate-400 hover:text-slate-200"
              >
                Load another save
              </button>
            </div>
            <DashboardOverview />
            <EditorTabs />
            <ExportPanel />
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
