/** Collect all files from a drop, including folder contents (Chrome/Edge/Firefox). */
export async function collectFilesFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<File[]> {
  const items = dataTransfer.items
  if (items?.length) {
    const fromEntries: File[] = []
    for (const item of Array.from(items)) {
      const entry = item.webkitGetAsEntry?.()
      if (entry) {
        fromEntries.push(...(await readEntry(entry, entry.name)))
      }
    }
    if (fromEntries.length > 0) return fromEntries
  }
  return Array.from(dataTransfer.files)
}

async function readEntry(entry: FileSystemEntry, path: string): Promise<File[]> {
  if (entry.isFile) {
    return new Promise((resolve, reject) => {
      ;(entry as FileSystemFileEntry).file(
        (file) => {
          attachRelativePath(file, path)
          resolve([file])
        },
        reject,
      )
    })
  }

  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader()
    const files: File[] = []

    await new Promise<void>((resolve, reject) => {
      const readBatch = () => {
        reader.readEntries(
          async (entries) => {
            if (!entries.length) {
              resolve()
              return
            }
            for (const child of entries) {
              const childPath = `${path}/${child.name}`
              files.push(...(await readEntry(child, childPath)))
            }
            readBatch()
          },
          reject,
        )
      }
      readBatch()
    })

    return files
  }

  return []
}

function attachRelativePath(file: File, relativePath: string): void {
  if (!file.webkitRelativePath) {
    Object.defineProperty(file, 'webkitRelativePath', {
      value: relativePath,
      configurable: true,
    })
  }
}

function parentPath(relativePath: string): string {
  const normalized = normalizePath(relativePath)
  const idx = normalized.lastIndexOf('/')
  return idx >= 0 ? normalized.slice(0, idx) : ''
}

function slotDir(file: File): string {
  return parentPath(file.webkitRelativePath || file.name)
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

function matchesName(file: File, targetName: string): boolean {
  const wanted = targetName.toLowerCase()
  if (file.name.toLowerCase() === wanted) return true
  const rel = file.webkitRelativePath ? normalizePath(file.webkitRelativePath).toLowerCase() : ''
  if (rel === wanted || rel.endsWith(`/${wanted}`)) return true
  return normalizePath(file.name).toLowerCase().endsWith(`/${wanted}`)
}

/** Pick one save slot when a folder or multi-slot selection is provided. */
export function pickSaveSlotFiles(files: File[]): {
  secure?: File
  param?: File
  icon?: File
  slotName?: string
} {
  const secureCandidates = files.filter((f) => matchesName(f, 'SECURE.BIN'))
  if (!secureCandidates.length) return {}

  const secure =
    secureCandidates.find((candidate) => {
      const dir = slotDir(candidate)
      return files.some(
        (f) => matchesName(f, 'PARAM.SFO') && slotDir(f) === dir,
      )
    }) ?? secureCandidates[0]

  const dir = slotDir(secure)
  const param = files.find((f) => matchesName(f, 'PARAM.SFO') && slotDir(f) === dir)
  const icon = files.find((f) => matchesName(f, 'ICON0.PNG') && slotDir(f) === dir)
  const slotName = dir ? dir.split('/').pop() : secure.webkitRelativePath?.split('/')[0]

  return { secure, param, icon, slotName }
}
