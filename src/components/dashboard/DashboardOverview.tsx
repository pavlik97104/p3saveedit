import { Shield, Clock, User, Swords } from 'lucide-react'
import { decryptionLayersLabel } from '@/core/crypto/decrypt-pipeline'
import { useSaveEditorStore } from '@/features/save-editor/useSaveEditorStore'
import { EU_TITLE_ID } from '@/core/constants'
import { classNameForId } from '@/data/game-catalog'

export function DashboardOverview() {
  const loaded = useSaveEditorStore((s) => s.loaded)
  if (!loaded) return null

  const { param, secure, general, slotName } = loaded
  const preview = param?.preview

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card icon={<User className="h-5 w-5" />} title="Hero" source="SECURE.BIN">
        <p className="text-lg font-semibold">{general.heroName || '—'}</p>
        {preview?.heroName && preview.heroName !== general.heroName && (
          <p className="text-xs text-slate-500">PARAM preview: {preview.heroName}</p>
        )}
      </Card>
      <Card icon={<Swords className="h-5 w-5" />} title="Class" source="SECURE.BIN">
        <p className="text-lg font-semibold">
          {classNameForId(general.classId)} Lv {general.classLevel}
        </p>
        {preview?.classLine && (
          <p className="text-xs text-slate-500">PARAM: {preview.classLine}</p>
        )}
      </Card>
      <Card icon={<Clock className="h-5 w-5" />} title="Play Time" source="SECURE.BIN">
        <p className="text-lg font-semibold">{general.playtimeFormatted}</p>
        {preview?.playTime && (
          <p className="text-xs text-slate-500">PARAM: {preview.playTime}</p>
        )}
      </Card>
      <Card icon={<Shield className="h-5 w-5" />} title="Region / File" source="PARAM.SFO + SECURE.BIN">
        <p className="text-sm">TITLE_ID: {param?.titleId ?? '—'}</p>
        <p className="text-sm">Slot: {slotName ?? param?.saveDirectory ?? '—'}</p>
        <p className="text-sm">
          SECURE.BIN: {secure.sizeClass.toLocaleString()} B ·{' '}
          {decryptionLayersLabel(secure.decryptionLayers)}
        </p>
        {param?.titleId && param.titleId !== EU_TITLE_ID && (
          <p className="mt-1 text-xs text-amber-400">Non-EU title ID detected</p>
        )}
      </Card>
      {preview?.lastQuest && (
        <div className="md:col-span-2 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">PARAM.SFO — Last quest</p>
          <p className="mt-1">{preview.lastQuest}</p>
          <p className="mt-1 text-xs text-slate-500">Load-screen preview only (read-only)</p>
        </div>
      )}
    </div>
  )
}

function Card({
  icon,
  title,
  source,
  children,
}: {
  icon: React.ReactNode
  title: string
  source: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-amber-400">
        {icon}
        <span className="text-sm font-medium">{title}</span>
      </div>
      {children}
      <p className="mt-2 text-xs text-slate-600">Source: {source}</p>
    </div>
  )
}
