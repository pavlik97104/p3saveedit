import { create } from 'zustand'
import { readGeneralSave, writeGeneralSave, type GeneralSaveData } from '@/core/binary/save-methods'
import { parseParamSfo, type ParsedParamSfo } from '@/core/formats/param-sfo'
import {
  exportSecureBin,
  isKnownSecureSize,
  loadSecureBinWithP3Hash,
  type SecureBinState,
} from '@/core/formats/secure-bin'
import { SIZE_P3HASH_CLASS } from '@/core/crypto/decrypt-pipeline'
import {
  loadP3HashModule,
  resetP3HashModuleLoad,
  type P3HashLoadStatus,
  type P3HashModule,
} from '@/core/crypto/p3hash'
import { probeIntegrity } from '@/core/validation/integrity'
import { validateRegion } from '@/core/validation/region'
import { pickSaveSlotFiles } from '@/core/io/collect-files'
import { SaveEditError } from '@/core/validation/errors'

export type LoadedFiles = {
  slotName?: string
  param?: ParsedParamSfo
  paramRaw?: ArrayBuffer
  iconRaw?: ArrayBuffer
  secure: SecureBinState
  general: GeneralSaveData
  integrityProbes: ReturnType<typeof probeIntegrity>
}

export type P3HashState = {
  status: 'idle' | 'loading' | P3HashLoadStatus
  module: P3HashModule | null
  error?: string
}

type SaveEditorState = {
  loaded: LoadedFiles | null
  error: string | null
  regionOverride: boolean
  p3hash: P3HashState
  /** Last dropped files — used to retry import after WASM becomes available. */
  pendingFiles: File[] | null
  initP3Hash: () => void
  retryP3HashLoad: () => void
  retryLastImport: () => Promise<void>
  loadFromFileList: (files: FileList | File[]) => Promise<void>
  updateGeneral: (patch: Partial<GeneralSaveData>) => void
  setRegionOverride: (value: boolean) => void
  exportSave: (reEncrypt: boolean) => Blob
  reset: () => void
}

async function fileToArrayBuffer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer()
}

async function resolveP3HashModule(
  current: P3HashState,
): Promise<{ module: P3HashModule | null; state: P3HashState }> {
  if (current.status === 'ready' && current.module) {
    return { module: current.module, state: current }
  }

  const result = await loadP3HashModule()
  const state: P3HashState = {
    status: result.status,
    module: result.module,
    error: result.error,
  }
  return { module: result.module, state }
}

export const useSaveEditorStore = create<SaveEditorState>((set, get) => ({
  loaded: null,
  error: null,
  regionOverride: false,
  p3hash: { status: 'idle', module: null },
  pendingFiles: null,

  initP3Hash: () => {
    const { p3hash } = get()
    if (p3hash.status !== 'idle') return
    set({ p3hash: { status: 'loading', module: null } })
    void loadP3HashModule().then((result) => {
      set({
        p3hash: {
          status: result.status,
          module: result.module,
          error: result.error,
        },
      })
    })
  },

  retryP3HashLoad: () => {
    resetP3HashModuleLoad()
    set({ p3hash: { status: 'loading', module: null, error: undefined } })
    void loadP3HashModule().then((result) => {
      set({
        p3hash: {
          status: result.status,
          module: result.module,
          error: result.error,
        },
      })
    })
  },

  retryLastImport: async () => {
    const { pendingFiles } = get()
    if (!pendingFiles?.length) return
    await get().loadFromFileList(pendingFiles)
  },

  loadFromFileList: async (fileList) => {
    const files = Array.from(fileList)
    set({ pendingFiles: files, error: null })

    try {
      const { secure: secureFile, param: paramFile, icon: iconFile, slotName } =
        pickSaveSlotFiles(files)
      if (!secureFile) {
        throw new SaveEditError(
          'SECURE.BIN is required. Drop the save folder (UCES01421_DATA0x) or use Select folder.',
        )
      }

      const secureBuffer = await fileToArrayBuffer(secureFile)
      const needsP3Hash =
        isKnownSecureSize(secureBuffer.byteLength) &&
        secureBuffer.byteLength === SIZE_P3HASH_CLASS

      let p3hash = get().p3hash
      if (needsP3Hash) {
        if (p3hash.status === 'error') {
          resetP3HashModuleLoad()
          p3hash = { status: 'idle', module: null }
        }
        if (p3hash.status === 'idle') {
          get().initP3Hash()
        }
        const resolved = await resolveP3HashModule(get().p3hash)
        p3hash = resolved.state
        set({ p3hash })
      }

      let param: ParsedParamSfo | undefined
      let paramRaw: ArrayBuffer | undefined
      if (paramFile) {
        paramRaw = await fileToArrayBuffer(paramFile)
        param = parseParamSfo(paramRaw)
        validateRegion(param, get().regionOverride)
      }

      const secure = loadSecureBinWithP3Hash(secureBuffer, p3hash.module, param)
      const general = readGeneralSave(secure.workingDecrypted, secure.offsetBias)

      let iconRaw: ArrayBuffer | undefined
      if (iconFile) iconRaw = await fileToArrayBuffer(iconFile)

      const integrityProbes = probeIntegrity(new Uint8Array(secure.workingDecrypted.buffer))

      set({
        loaded: { slotName, param, paramRaw, iconRaw, secure, general, integrityProbes },
        error: null,
        pendingFiles: null,
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to load save'
      set({
        error: message,
        loaded: null,
      })
    }
  },

  updateGeneral: (patch) => {
    const { loaded } = get()
    if (!loaded) return
    writeGeneralSave(loaded.secure.workingDecrypted, patch, loaded.secure.offsetBias)
    const general = readGeneralSave(loaded.secure.workingDecrypted, loaded.secure.offsetBias)
    set({
      loaded: {
        ...loaded,
        secure: { ...loaded.secure, dirty: true },
        general,
      },
    })
  },

  setRegionOverride: (value) => set({ regionOverride: value }),

  exportSave: (reEncrypt) => {
    const { loaded, p3hash } = get()
    if (!loaded) throw new SaveEditError('No save loaded')
    const bytes = exportSecureBin(loaded.secure, { reEncrypt }, p3hash.module)
    return new Blob([Uint8Array.from(bytes)], { type: 'application/octet-stream' })
  },

  reset: () => set({ loaded: null, error: null, pendingFiles: null }),
}))
