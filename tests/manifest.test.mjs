// What the manifest promises VS Code, checked because getting it wrong is silent: an extension that
// does not declare Restricted Mode support is switched off there whole, highlighting included, and
// the file just reads "Plain Text".

import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const source = readFileSync(join(root, "src", "extension.ts"), "utf8")

let failed = 0
const check = (ok, what) => {
  if (!ok) {
    failed++
    console.error("FAIL " + what)
  }
}

const trust = manifest.capabilities?.untrustedWorkspaces
check(trust?.supported === "limited" || trust?.supported === true,
  "capabilities.untrustedWorkspaces.supported is \"limited\" (or true), so Restricted Mode keeps the highlighting")
check(trust?.supported !== "limited" || (trust.restrictedConfigurations ?? []).includes("slate.path"),
  "slate.path is a restricted configuration: an untrusted folder must not choose the program a command runs")
check(trust?.supported !== "limited" || /workspace\.isTrusted/.test(source),
  "src/extension.ts asks workspace.isTrusted before running slate")
check(manifest.capabilities?.virtualWorkspaces !== undefined,
  "capabilities.virtualWorkspaces is declared")

const langs = manifest.contributes?.languages ?? []
const slate = langs.find((l) => l.id === "slate")
check(slate !== undefined, "a language with id slate is contributed")
check(slate?.extensions?.includes(".sl") && slate?.extensions?.includes(".slx"), "slate covers .sl and .slx")
check((manifest.contributes?.grammars ?? []).some((g) => g.language === "slate" && g.scopeName === "source.slate"),
  "the grammar is attached to the slate language")

if (failed > 0) {
  console.error(failed + " manifest check(s) failed")
  process.exit(1)
}
console.log("manifest: 7 checks passed")
