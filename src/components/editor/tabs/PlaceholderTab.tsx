import type { EditorTab, SaveFieldDef } from '@/data/save-field-registry'

export function PlaceholderTab({ tab, fields }: { tab: EditorTab; fields: SaveFieldDef[] }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        {tab.charAt(0).toUpperCase() + tab.slice(1)} fields from p3save port — pending offset
        verification.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {fields.map((f) => (
          <li
            key={f.id}
            className="flex items-center justify-between rounded border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm"
          >
            <span className="text-slate-300">{f.label}</span>
            <span className="text-xs text-slate-500">
              {f.verified ? `0x${f.offset?.toString(16)}` : 'pending'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
