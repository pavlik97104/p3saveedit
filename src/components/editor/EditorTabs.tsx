import { useState } from 'react'
import type { EditorTab } from '@/data/save-field-registry'
import { fieldsForTab } from '@/data/save-field-registry'
import { GeneralTab } from '@/components/editor/tabs/GeneralTab'
import { PlaceholderTab } from '@/components/editor/tabs/PlaceholderTab'
import { SystemTab } from '@/components/editor/tabs/SystemTab'

const TABS: { id: EditorTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'hideout', label: 'Hideout' },
  { id: 'items', label: 'Items' },
  { id: 'team', label: 'Team' },
  { id: 'flags', label: 'Flags' },
  { id: 'system', label: 'System' },
]

export function EditorTabs() {
  const [active, setActive] = useState<EditorTab>('general')

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-1 border-b border-slate-700">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              active === tab.id
                ? 'border-b-2 border-amber-400 text-amber-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {active === 'general' && <GeneralTab />}
        {active === 'system' && <SystemTab />}
        {active !== 'general' && active !== 'system' && (
          <PlaceholderTab tab={active} fields={fieldsForTab(active)} />
        )}
      </div>
    </div>
  )
}
