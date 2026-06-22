import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'
import { CLASS_OPTIONS } from '@/data/game-catalog'
import { parsePlayTimeString } from '@/core/formats/param-sfo'

export function GeneralTab() {
  const loaded = useSaveEditorStore((s) => s.loaded)
  const updateGeneral = useSaveEditorStore((s) => s.updateGeneral)
  if (!loaded) return null

  const { general } = loaded

  return (
    <div className="grid max-w-xl gap-4">
      <Field label="Hero Name" verified>
        <input
          className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"
          maxLength={16}
          value={general.heroName}
          onChange={(e) => updateGeneral({ heroName: e.target.value })}
        />
      </Field>
      <Field label="Class ID" verified>
        <select
          className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"
          value={general.classId}
          onChange={(e) => updateGeneral({ classId: Number(e.target.value) })}
        >
          {CLASS_OPTIONS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.id})
            </option>
          ))}
          {!CLASS_OPTIONS.some((c) => c.id === general.classId) && (
            <option value={general.classId}>Unknown ({general.classId})</option>
          )}
        </select>
      </Field>
      <Field label="Class Level" verified>
        <input
          type="number"
          min={1}
          max={40}
          className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"
          value={general.classLevel}
          onChange={(e) => updateGeneral({ classLevel: Number(e.target.value) })}
        />
      </Field>
      <Field label="Play Time (HH:MM:SS)" verified>
        <input
          className="w-full rounded border border-slate-600 bg-slate-950 px-3 py-2"
          value={general.playtimeFormatted}
          onChange={(e) => {
            const secs = parsePlayTimeString(e.target.value)
            if (secs !== null) updateGeneral({ playtimeSeconds: secs })
          }}
        />
        <p className="mt-1 text-xs text-slate-500">{general.playtimeSeconds} seconds</p>
      </Field>
    </div>
  )
}

function Field({
  label,
  verified,
  children,
}: {
  label: string
  verified?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-2 text-sm text-slate-300">
        {label}
        {verified && (
          <span className="rounded bg-emerald-900/50 px-1.5 py-0.5 text-xs text-emerald-400">
            verified
          </span>
        )}
      </span>
      {children}
    </label>
  )
}
