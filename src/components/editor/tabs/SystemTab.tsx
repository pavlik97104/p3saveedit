import { AlertTriangle } from 'lucide-react'
import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'

export function SystemTab() {
  const loaded = useSaveEditorStore((s) => s.loaded)
  if (!loaded) return null

  const { secure, integrityProbes } = loaded

  return (
    <div className="max-w-2xl space-y-6">
      <section className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
        <h3 className="font-medium text-amber-400">Encryption</h3>
        <ul className="mt-2 space-y-1 text-sm text-slate-300">
          <li>State on load: {secure.encryptionState}</li>
          <li>Size class: {secure.sizeClass} bytes</li>
          <li>Dirty: {secure.dirty ? 'yes (unsaved edits)' : 'no'}</li>
        </ul>
      </section>

      <section className="rounded-lg border border-slate-700 bg-slate-900/50 p-4">
        <h3 className="font-medium text-amber-400">Integrity probes</h3>
        <p className="mt-1 text-xs text-slate-500">
          Invizimals-style 0x30 / 0x0C bypass is not confirmed for Patapon 3. Values shown for
          research only.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {integrityProbes.map((p) => (
            <li key={p.offset} className="rounded bg-slate-950 px-3 py-2">
              <span className="font-mono text-amber-200">{p.label}</span> = {p.value}{' '}
              <span className="text-slate-500">(0x{p.value.toString(16)})</span>
              <p className="text-xs text-slate-500">{p.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex gap-3 rounded-lg border border-amber-700/50 bg-amber-950/30 p-4">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
        <div className="text-sm">
          <p className="font-medium text-amber-200">After editing — hash workflow</p>
          <p className="mt-1 text-slate-300">
            Patapon 3 save hash is unknown. After export, load in PPSSPP/PSP with{' '}
            <strong>Disable HCheck</strong> CWCheat enabled, then save once in-game. See Help for
            EUR codes.
          </p>
        </div>
      </section>
    </div>
  )
}
