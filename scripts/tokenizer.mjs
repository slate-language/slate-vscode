// A vscode-textmate registry over this repo's grammar, shared by the leak check and the screenshot.

import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import vsctm from "vscode-textmate"
import oniguruma from "vscode-oniguruma"

const require = createRequire(import.meta.url)

export const root = join(dirname(fileURLToPath(import.meta.url)), "..")

export async function loadGrammar() {
  const wasm = readFileSync(require.resolve("vscode-oniguruma/release/onig.wasm")).buffer
  await oniguruma.loadWASM(wasm)

  const registry = new vsctm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
      createOnigString: (s) => new oniguruma.OnigString(s),
    }),
    loadGrammar: async (scopeName) => {
      if (scopeName !== "source.slate") return null
      const file = join(root, "syntaxes", "slate.tmLanguage.json")
      return vsctm.parseRawGrammar(readFileSync(file, "utf8"), file)
    },
  })

  return registry.loadGrammar("source.slate")
}

export const INITIAL = vsctm.INITIAL
