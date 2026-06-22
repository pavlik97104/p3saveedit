import { useState } from 'react'
import { GITHUB_REPO_URL } from '@/core/constants'

type ModalId = 'about' | 'help' | 'contact' | null

export function Header() {
  const [modal, setModal] = useState<ModalId>(null)

  return (
    <>
      <header className="border-b border-slate-800 bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-amber-400">p3saveedit</h1>
            <p className="text-xs text-slate-500">Patapon 3 EU save editor · UCES01421</p>
          </div>
          <nav className="flex gap-2">
            {(['about', 'help', 'contact'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setModal(id)}
                className="rounded px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 capitalize"
              >
                {id}
              </button>
            ))}
          </nav>
        </div>
      </header>
      {modal && <Modal title={modal} onClose={() => setModal(null)} />}
    </>
  )
}

function Modal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-xl">
        <h2 className="text-lg font-semibold capitalize text-amber-400">{title}</h2>
        <div className="mt-4 space-y-3 text-sm text-slate-300">
          {title === 'about' && <AboutContent />}
          {title === 'help' && <HelpContent />}
          {title === 'contact' && <ContactContent />}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600"
        >
          Close
        </button>
      </div>
    </div>
  )
}

function AboutContent() {
  return (
    <>
      <p>
        <strong>p3saveedit</strong> is a client-side editor for Patapon 3 (PSP) European saves
        (TITLE_ID UCES01421). All processing happens in your browser — files never leave your
        device.
      </p>
      <p>
        Field offsets and structure are derived from{' '}
        <strong>Madwig&apos;s p3save</strong> (p3s.exe) and validated against sample save diffs.
      </p>
      <p className="text-slate-500">
        PARAM.SFO provides the load-screen preview only. Gameplay edits apply to SECURE.BIN.
      </p>
    </>
  )
}

function HelpContent() {
  return (
    <>
      <p>
        <strong>Loading:</strong> Drop your save folder or SECURE.BIN + PARAM.SFO. Camellia-encrypted
        PSP files and PPSSPP unencrypted exports are supported for the 178,848-byte size class.
      </p>
      <p>
        <strong>After editing:</strong> Patapon 3 uses an unknown save hash. Export your file, then
        in PPSSPP enable this EUR CWCheat (Disable HCheck — Madwig/Owocek):
      </p>
      <pre className="overflow-x-auto rounded bg-slate-950 p-3 text-xs text-amber-100">
        {`_C1 # Disable HCheck
_L 0xD0235CB0 0x00000018
_L 0x20235CB0 0x8E050000
_L 0xD0235FA4 0x00000018
_L 0x20235FA4 0x8E050000`}
      </pre>
      <p>Load the modified save, then save once in-game. You can disable the cheat until the next edit.</p>
      <p className="text-amber-200/80">Always back up your save folder before editing.</p>
    </>
  )
}

function ContactContent() {
  return (
    <>
      <p>
        Source code, issues, and contributions:{' '}
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-400 underline hover:text-amber-300"
        >
          GitHub repository
        </a>
      </p>
      <p className="text-slate-500">
        Report bugs or request features via GitHub Issues. Pull requests welcome — see{' '}
        <code className="text-slate-400">CONTRIBUTING.md</code>.
      </p>
    </>
  )
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800 py-4 text-center text-xs text-slate-500">
      UCES01421 · 100% client-side · Back up saves before editing
    </footer>
  )
}
