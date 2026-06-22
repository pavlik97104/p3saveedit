import { register } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const dir = dirname(fileURLToPath(import.meta.url))
register(pathToFileURL(join(dir, "node-ts-alias-loader.mjs")).href)
