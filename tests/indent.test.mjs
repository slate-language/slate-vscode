// Checks language-configuration.json's indentation patterns against lines that open a block in slate
// (docs/reference/statements.md, functions.md, classes.md, elements.md, and the layout rules in
// lexical.md) and lines that do not. Each line is taken from slate's docs or its sibling repos.

import { readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const config = JSON.parse(readFileSync(join(root, "language-configuration.json"), "utf8"))
const increase = new RegExp(config.indentationRules.increaseIndentPattern)
const decrease = new RegExp(config.indentationRules.decreaseIndentPattern)
const outdent = config.onEnterRules.map((r) => new RegExp(r.beforeText))

const opens = [
  "add(a, b) =",                              // a definition whose body is below its `=`
  "Counter({ start = 0 }) =",
  "export avatar({ name = \"?\", src = null }) =",
  "export makeApi(options: object) -> object", // a block definition with a result type
  "async main()",
  "export clamp_all(xs)",
  "    area(self) = self match",              // `match` at the end of a line
  "    describe(self)",                       // a method head
  "    get area(self)",
  "    set width(self, v)",
  "    on record(self, amount, note)",
  "    new(var w, var h)",
  "class Square from Shape",
  "class Pen is Drawable",
  "export class Notes",
  "data Shape",
  "actor Ledger",
  "if x > 0",
  "    elif n < 10",
  "else",
  "while i < 2",
  "for name in args",
  "    for i in 0..<xs.length do",
  "    'search for a in [1, 2, 3]",
  "loop",
  "try",
  "catch e",
  "    catch { message: \"empty\" }",
  "    catch e if e.message == \"too big\"",
  "forEach([1, 2, 3], x ->",                 // `->` at the end of a line
  "setTimeout(() ->",
  "val out = if file == null",               // an `if` expression with its branches below
  "val total =",
  "    <div class=\"counter\">",              // an element whose children are below it
  "        <Page brand=\"the board\">",
  "    | n < 0 =",
]

const stays = [
  "double(x) = x * 2",
  "print(double(21), add(1, 2))",
  "    style(tokens)",
  "if x > 1 then return x",
  "    if a * b > limit then break 'search [a, b]",
  "val name = \"slate\"",
  "    for i in 0..<n do push(out, i)",
  "    <img class={cls} src={file}/>",
  "        <p>{count}</p>",
  "    Circle(r) -> 3 * r * r",
  "    | n < 0 = \"negative\"",
  "// if this were code it would open a block",
  "x = y // the comment ends with =",
  "    </div>",
  "end grade",
]

const dedents = ["else", "    elif n < 10", "    catch e", "end find_first", "    </div>"]
const nodedents = ["elsewhere = 1", "    ending()", "    val e = 1"]
const outdents = ["        return 1", "    break", "        continue", "    throw \"no\""]

let failed = 0
const check = (what, ok, line) => {
  if (!ok) {
    failed++
    console.log(`FAIL  ${what}: ${JSON.stringify(line)}`)
  }
}

for (const l of opens) check("should indent after", increase.test(l), l)
for (const l of stays) check("should not indent after", !increase.test(l), l)
for (const l of dedents) check("should dedent", decrease.test(l), l)
for (const l of nodedents) check("should not dedent", !decrease.test(l), l)
for (const l of outdents) check("should outdent after", outdent.some((r) => r.test(l)), l)

const total = opens.length + stays.length + dedents.length + nodedents.length + outdents.length
console.log(`indentation rules: ${total - failed}/${total} passed`)
process.exit(failed === 0 ? 0 : 1)
