// Prints each token of a file with its scopes -- the tool for writing a grammar test.
//
//   node scripts/scopes.mjs <file> [first-line] [last-line]

import { readFileSync } from "node:fs"
import { loadGrammar, INITIAL } from "./tokenizer.mjs"

const [file, from = "1", to = "1000000"] = process.argv.slice(2)
const grammar = await loadGrammar()
const text = readFileSync(file, "utf8").split(/\r?\n/)
let stack = INITIAL

for (let i = 0; i < text.length; i++) {
  const r = grammar.tokenizeLine(text[i], stack)
  stack = r.ruleStack
  if (i + 1 < Number(from) || i + 1 > Number(to)) continue
  console.log(`${i + 1}: ${text[i]}`)
  for (const t of r.tokens) {
    const s = text[i].slice(t.startIndex, t.endIndex)
    if (s.trim() === "") continue
    console.log(`    ${JSON.stringify(s)}  ${t.scopes.slice(1).join(" ")}`)
  }
}
