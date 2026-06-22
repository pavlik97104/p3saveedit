/**
 * P3Hash layer for Patapon 3 SECURE.BIN (178,864-byte saves).
 * Loads optional WASM from /public/p3hash.js (npm run build:p3hash-wasm).
 */
export type P3HashModule = {
  decryptBuffer: (data: Uint8Array) => Uint8Array
  encryptBuffer: (data: Uint8Array) => Uint8Array
}

export type P3HashLoadStatus = 'ready' | 'unavailable' | 'error'

export type P3HashLoadResult = {
  module: P3HashModule | null
  status: P3HashLoadStatus
  error?: string
}

let modulePromise: Promise<P3HashLoadResult> | null = null

type EmscriptenFactory = (opts?: {
  locateFile?: (path: string) => string
}) => Promise<{
  _malloc: (n: number) => number
  _free: (p: number) => void
  _p3hash_decrypt_buffer: (ptr: number, len: number) => void
  _p3hash_encrypt_buffer: (ptr: number, len: number) => void
  HEAPU8: Uint8Array
}>

function publicAssetUrl(name: string): string {
  return new URL(`${import.meta.env.BASE_URL}${name}`, window.location.href).href
}

/** Vite forbids `import()` on /public files; fetch and import via blob URL instead. */
async function importPublicScript(url: string): Promise<EmscriptenFactory> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (${res.status})`)
  }
  const source = await res.text()
  const blobUrl = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  try {
    const mod = (await import(/* @vite-ignore */ blobUrl)) as { default: EmscriptenFactory }
    return mod.default
  } finally {
    URL.revokeObjectURL(blobUrl)
  }
}

/** Clear cached load promise so the next call retries (e.g. after building WASM). */
export function resetP3HashModuleLoad(): void {
  modulePromise = null
}

/** Load WASM module; result is cached for the session. */
export function loadP3HashModule(): Promise<P3HashLoadResult> {
  if (!modulePromise) {
    modulePromise = loadP3HashModuleInner()
  }
  return modulePromise
}

async function loadP3HashModuleInner(): Promise<P3HashLoadResult> {
  try {
    const scriptUrl = publicAssetUrl('p3hash.js')
    const factory = await importPublicScript(scriptUrl)
    const mod = await factory({
      locateFile: (path) => publicAssetUrl(path),
    })

    const run = (fn: (ptr: number, len: number) => void, data: Uint8Array) => {
      const ptr = mod._malloc(data.byteLength)
      try {
        mod.HEAPU8.set(data, ptr)
        fn(ptr, data.byteLength)
        return mod.HEAPU8.slice(ptr, ptr + data.byteLength)
      } finally {
        mod._free(ptr)
      }
    }

    return {
      module: {
        decryptBuffer: (data) => run(mod._p3hash_decrypt_buffer, data),
        encryptBuffer: (data) => run(mod._p3hash_encrypt_buffer, data),
      },
      status: 'ready',
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : 'P3Hash WASM failed to load'
    const hint = message.includes('404') || message.includes('Failed to fetch')
      ? ' Run `npm run build:p3hash-wasm` and ensure public/p3hash.js and public/p3hash.wasm are deployed.'
      : ''
    return {
      module: null,
      status: 'error',
      error: message + hint,
    }
  }
}

export function isP3HashSizeClass(byteLength: number): boolean {
  return byteLength === 178864
}
