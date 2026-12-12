// Runs the grammar over every real .sl / .slx file in slate's repo and its sibling packages, and fails
// if any file ends with a region still open -- an unterminated string, element or hole whose scope
// would run to the end of the file -- or if a string stays open across an implausible number of lines.
//
// The corpus is found beside this repo (../slate, ../lath, ...); SLATE_CORPUS overrides it with a
// colon-separated list of directories. A directory that is not there is reported and skipped, so the
// check still runs on a machine holding only some of them -- but it fails if it found no file at all.

import { readdirSync, readFileSync, statSync, existsSync } from "node:fs"
import { join, relative } from "node:path"
import { loadGrammar, INITIAL, root } from "./tokenizer.mjs"

const sibling = (p) => join(root, "..", p)

const dirs = process.env.SLATE_CORPUS
  ? process.env.SLATE_CORPUS.split(":")
  : ["slate/examples", "slate/tests", "slate/site", "lath", "mortar", "sluice", "board"].map(sibling)

// A string longer than this many lines is taken to be a quote the grammar mismatched. The longest
// real one in the corpus is a multi-line literal of a few dozen lines.
const MAX_STRING_LINES = Number(process.env.MAX_STRING_LINES ?? 80)

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) yield* walk(p)
    else if (/\.slx?$/.test(name)) yield p
  }
}

const grammar = await loadGrammar()

let files = 0
let lines = 0
let shebangs = 0
const failures = []

for (const dir of dirs) {
  if (!existsSync(dir)) {
    console.log(`skip  ${dir} (not there)`)
    continue
  }

  for (const file of walk(dir)) {
    files++
    const text = readFileSync(file, "utf8").split(/\r?\n/)
    let stack = INITIAL
    let stringFrom = -1

    for (let i = 0; i < text.length; i++) {
      const r = grammar.tokenizeLine(text[i], stack, 5000)

      // A `#!` line can only be asserted on a real file: a grammar test's first line is its header.
      if (i === 0 && text[0].startsWith("#!")) {
        shebangs++
        if (!r.tokens.every((t) => t.scopes.includes("comment.line.shebang.slate"))) {
          failures.push(`${file}:1: the #! line is not scoped as a shebang comment`)
        }
      }

      if (r.stoppedEarly) failures.push(`${file}:${i + 1}: tokenizing stopped early (time limit)`)
      stack = r.ruleStack
      lines++

      // Is a string scope still open at the end of this line?
      const last = r.tokens[r.tokens.length - 1]
      const open = last && last.scopes.some((s) => s.startsWith("string.")) && stack.depth > 1
      if (open) {
        if (stringFrom < 0) stringFrom = i
        else if (i - stringFrom === MAX_STRING_LINES) {
          failures.push(`${file}:${stringFrom + 1}: a string stays open for more than ${MAX_STRING_LINES} lines`)
        }
      } else stringFrom = -1
    }

    if (stack.depth > 1) {
      // Re-run to name the line where the region that never closed began.
      let s = INITIAL
      let lastRoot = 0
      let scopes = []
      for (let i = 0; i < text.length; i++) {
        const r = grammar.tokenizeLine(text[i], s)
        s = r.ruleStack
        if (s.depth === 1) lastRoot = i + 1
        scopes = r.tokens[r.tokens.length - 1]?.scopes ?? scopes
      }
      failures.push(`${file}:${lastRoot + 1}: a region opened here is still open at the end of the file (${scopes.slice(1).join(" ")})`)
    }
  }
}

for (const f of failures) console.log(`LEAK  ${relative(process.cwd(), f.split(":")[0])}:${f.split(":").slice(1).join(":")}`)

console.log(`${files} files, ${lines} lines, ${shebangs} #! lines checked, ${failures.length} failures`)

if (files === 0) {
  console.log("no slate files found -- set SLATE_CORPUS to the directories to check")
  process.exit(1)
}

process.exit(failures.length === 0 ? 0 : 1)
