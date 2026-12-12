// Renders screenshots/sample.sl and sample.slx through this grammar with shiki, in VS Code's Dark+ and
// Light+ themes, to an HTML page, and photographs it with headless Chrome.
//
//   npm run screenshot            -> screenshots/slate-sl.png, screenshots/slate-slx.png
//   CHROME=/path/to/chrome npm run screenshot

import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { join } from "node:path"
import { createHighlighter } from "shiki"
import { root } from "./tokenizer.mjs"

const grammar = JSON.parse(readFileSync(join(root, "syntaxes", "slate.tmLanguage.json"), "utf8"))
const highlighter = await createHighlighter({
  themes: ["dark-plus", "light-plus"],
  langs: [{ ...grammar, name: "slate" }],
})

const chrome =
  process.env.CHROME ??
  ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(
    existsSync,
  )

for (const [file, png] of [
  ["sample.sl", "slate-sl.png"],
  ["sample.slx", "slate-slx.png"],
]) {
  const code = readFileSync(join(root, "screenshots", file), "utf8")
  const panes = ["dark-plus", "light-plus"]
    .map((theme) => highlighter.codeToHtml(code, { lang: "slate", theme }))
    .join("\n")
  const html = `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; display: flex; background: #888; }
    pre { margin: 0; padding: 16px 20px; font: 13px/1.45 Menlo, monospace; flex: 1; min-height: 100vh; box-sizing: border-box; }
  </style>${panes}`
  const page = join(root, "screenshots", file.replace(".", "-") + ".html")
  writeFileSync(page, html)

  if (!chrome) {
    console.log(`no Chrome found; wrote ${page}`)
    continue
  }

  const lines = code.split("\n").length
  const out = join(root, "screenshots", png)
  execFileSync(chrome, [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    `--window-size=1700,${Math.ceil(lines * 18.9 + 40)}`,
    `--screenshot=${out}`,
    `file://${page}`,
  ], { stdio: "ignore" })
  console.log(out)
}
