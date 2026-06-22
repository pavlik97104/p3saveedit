import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const srcRoot = join(root, "src")

function resolveAlias(specifier) {
  if (!specifier.startsWith("@/")) return null
  const rel = specifier.slice(2)
  const candidates = [
    join(srcRoot, rel),
    join(srcRoot, `${rel}.ts`),
    join(srcRoot, `${rel}.tsx`),
    join(srcRoot, rel, "index.ts"),
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return join(srcRoot, `${rel}.ts`)
}

export async function resolve(specifier, context, nextResolve) {
  const mapped = resolveAlias(specifier)
  if (mapped) {
    return nextResolve(pathToFileURL(mapped).href, context)
  }
  return nextResolve(specifier, context)
}
