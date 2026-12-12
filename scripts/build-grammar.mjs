// Writes syntaxes/slate.tmLanguage.json.
//
// The grammar is authored here rather than as JSON because its regular expressions are full of
// backslashes, and String.raw keeps each one written exactly as Oniguruma reads it. The JSON is the
// artifact VS Code loads and is committed; `npm test` rebuilds it first so the two cannot drift.
//
// Sources of truth, in slate's repo:
//   dev/slatelang/slate/lex.sysl  -- `word_kind` (the hard keywords), `punct_kind` (every operator),
//                                    `opens_element` / `scan_slx_*` (where an element begins, tag mode)
//   docs/reference/*.md           -- the soft words and the forms built from them

import { writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"

const r = String.raw

const ID = r`[A-Za-z_][A-Za-z0-9_]*`

// A bracketed parameter list, balanced three levels deep -- enough for a destructuring parameter
// holding a call in its default, which is the deepest the corpus writes on one line.
const PARAMS = r`\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)`
const TPARAMS = r`(?:\[[^\[\]]*\])?`

// Words a definition-looking line may begin with that are not a definition's name.
const NOT_A_NAME = r`(?!(?:if|elif|else|then|while|for|in|loop|do|match|break|continue|return|true|false|null|undefined|async|await|yield|is|with|import|export|try|catch|throw|val|var|end|not|using|require|ensure)\b)`

// The hard keywords: `word_kind` in lex.sysl, every entry. `end` is soft and is not here.
const KW_CONDITIONAL = ["if", "then", "elif", "else", "match"]
const KW_LOOP = ["while", "for", "in", "loop", "do"]
const KW_FLOW = ["break", "continue", "return", "try", "catch", "throw", "yield", "await"]

// A `<` begins an element only where an operand is expected (`opens_element`): after anything that
// cannot end an operand. A TextMate rule cannot see the previous TOKEN, so this is the same question
// asked of the previous non-blank characters -- an operator or opening bracket, a keyword after which
// an expression starts, or the start of a line.
const ELEMENT_AFTER = r`(?<=^|[(\[{,=:?&|!+\-*/%~^>;]|\breturn|\bthen|\belse|\byield|\bawait|\bdo|\bin|\bthrow)`

const TAG_NAME = r`(?:([a-z][A-Za-z0-9_\-]*)(?![A-Za-z0-9_.\-])|([A-Za-z_][A-Za-z0-9_\-]*(?:\.[A-Za-z_][A-Za-z0-9_\-]*)*))`

const elementBody = {
  // `/>` ends a self-closing element; `</name>` ends one with children. Inside a tag whitespace,
  // newlines included, separates nothing, so `</ div >` is a closing tag too.
  end: r`(/>)|(?:(</)\s*` + TAG_NAME + r`?\s*(>))`,
  endCaptures: {
    1: { name: "punctuation.definition.tag.end.slate" },
    2: { name: "punctuation.definition.tag.begin.slate" },
    3: { name: "entity.name.tag.slate" },
    4: { name: "support.class.component.slate" },
    5: { name: "punctuation.definition.tag.end.slate" },
  },
  patterns: [{ include: "#element-tag-open" }, { include: "#element-children" }],
}

const grammar = {
  $schema: "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
  name: "Slate",
  scopeName: "source.slate",
  fileTypes: ["sl", "slx"],
  patterns: [
    { include: "#shebang" },
    { include: "#statement" },
  ],
  repository: {
    shebang: {
      // `#!` is read at the very first byte and nowhere else; `#` is not a comment in slate.
      match: r`\A(#!).*$`,
      name: "comment.line.shebang.slate",
      captures: { 1: { name: "punctuation.definition.comment.slate" } },
    },

    statement: {
      patterns: [
        { include: "#comment" },
        { include: "#annotation" },
        { include: "#import" },
        { include: "#declaration" },
        { include: "#definition" },
        { include: "#guard" },
        { include: "#contract" },
        { include: "#end-marker" },
        { include: "#expression" },
      ],
    },

    comment: {
      // `//` to the end of the line. There is no block comment.
      match: r`(//).*$`,
      name: "comment.line.double-slash.slate",
      captures: { 1: { name: "punctuation.definition.comment.slate" } },
    },

    annotation: {
      // `@test`, `@setup`, `@teardown`, `@setupAll`, `@teardownAll` -- the lexer reads `@` as a
      // token of its own and the word after it as a name.
      // An annotation on a line of its own marks the definition on the next non-blank line, so that
      // line's name is a definition's even in the block form `name()` with nothing after it.
      patterns: [
        {
          begin: r`(@)(` + ID + r`)(?=\s*(?://.*)?$)`,
          beginCaptures: {
            1: { name: "punctuation.definition.annotation.slate" },
            2: { name: "storage.type.annotation.slate" },
          },
          end: r`^\s*(?:(export)\s+)?(?:(async)\s+)?` + NOT_A_NAME + r`(` + ID + r`)(?=\s*\()|^(?=\s*\S)`,
          endCaptures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "entity.name.function.slate" },
          },
          name: "meta.annotation.slate",
          patterns: [{ include: "#comment" }],
        },
        {
          match: r`(@)(` + ID + r`)`,
          name: "meta.annotation.slate",
          captures: {
            1: { name: "punctuation.definition.annotation.slate" },
            2: { name: "storage.type.annotation.slate" },
          },
        },
      ],
    },

    import: {
      // `import { a, b as c } from "./file.sl"`, `import * as m from slate:time`,
      // `import styles from "./x.css"`, `import "./x.css"`. The brace list may span lines.
      // The statement ends at its specifier, wherever the brace list put it; a blank line or the next
      // statement ends one that never reached a `from`, so a broken import cannot run on.
      patterns: [
        {
          match: r`^\s*(import)\s+("(?:[^"\\]|\\.)*")`,
          name: "meta.import.slate",
          captures: {
            1: { name: "keyword.control.import.slate" },
            2: { patterns: [{ include: "#string" }] },
          },
        },
        {
          begin: r`^\s*(import)\b`,
          beginCaptures: { 1: { name: "keyword.control.import.slate" } },
          end: r`\b(from)\s+(?:("(?:[^"\\]|\\.)*")|(` + ID + r`(?:[:/][A-Za-z0-9_.\-/]+)*))|^(?=\s*$)|^(?=\s*(?:import|export|val|var)\b)`,
          endCaptures: {
            1: { name: "keyword.control.from.slate" },
            2: { patterns: [{ include: "#string" }] },
            3: { name: "entity.name.namespace.slate" },
          },
          name: "meta.import.slate",
          patterns: [
            {
              begin: r`\{`,
              beginCaptures: { 0: { name: "punctuation.definition.block.begin.slate" } },
              end: r`\}`,
              endCaptures: { 0: { name: "punctuation.definition.block.end.slate" } },
              patterns: [
                { include: "#comment" },
                { match: r`\bas\b`, name: "keyword.control.as.slate" },
                { match: ID, name: "variable.other.readwrite.alias.slate" },
                { match: ",", name: "punctuation.separator.comma.slate" },
              ],
            },
            { include: "#comment" },
            { match: r`\bas\b`, name: "keyword.control.as.slate" },
            { match: r`\*`, name: "constant.language.import-export-all.slate" },
            { match: ID, name: "variable.other.readwrite.alias.slate" },
          ],
        },
      ],
    },

    declaration: {
      patterns: [
        {
          // `class Name[T] from Base is Drawable`, and `actor Name` the same way.
          match: r`^\s*(?:(export)\s+)?(class|actor)\s+(` + ID + r`)(?:\s*(\[[^\]]*\]))?(?:\s+(from)\s+(` + ID + r`(?:\.` + ID + r`)*))?(?:\s+(is)\b)?`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.type.class.slate" },
            3: { name: "entity.name.type.class.slate" },
            4: { patterns: [{ include: "#type-parameters" }] },
            5: { name: "storage.modifier.extends.slate" },
            6: { name: "entity.other.inherited-class.slate" },
            7: { name: "keyword.operator.expression.is.slate" },
          },
        },
        {
          // `data Shape`, its variants on the indented lines below.
          match: r`^\s*(?:(export)\s+)?(data)\s+(` + ID + r`)(?:\s*(\[[^\]]*\]))?`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.type.data.slate" },
            3: { name: "entity.name.type.data.slate" },
            4: { patterns: [{ include: "#type-parameters" }] },
          },
        },
        {
          // `type Point = ...`, `opaque type Id = ...`, `type Pair[T] = [T, T]`.
          match: r`^\s*(?:(export)\s+)?(?:(opaque)\s+)?(type)\s+(` + ID + r`)(?:\s*(\[[^\]]*\]))?`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.opaque.slate" },
            3: { name: "storage.type.type.slate" },
            4: { name: "entity.name.type.alias.slate" },
            5: { patterns: [{ include: "#type-parameters" }] },
          },
        },
        {
          // `external localStorage`, `external clipboard = "navigator.clipboard"`.
          match: r`^\s*(?:(export)\s+)?(external)\s+(` + ID + r`)`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.type.external.slate" },
            3: { name: "variable.other.declaration.slate" },
          },
        },
        {
          // `using file = open(...)`, a `val` released when its block is left.
          match: r`^\s*(using)\s+(` + ID + r`)?`,
          captures: {
            1: { name: "storage.type.using.slate" },
            2: { name: "variable.other.declaration.slate" },
          },
        },
      ],
    },

    "type-parameters": {
      match: r`(\[)([^\]]*)(\])`,
      captures: {
        1: { name: "punctuation.definition.typeparameters.begin.slate" },
        2: { patterns: [{ match: ID, name: "entity.name.type.parameter.slate" }, { match: ",", name: "punctuation.separator.comma.slate" }] },
        3: { name: "punctuation.definition.typeparameters.end.slate" },
      },
    },

    definition: {
      // There is no keyword on a function: a name, a parameter list, then `=`, `->` and a result
      // type, or a guard. A head followed only by an indented block is indistinguishable from a call
      // standing as a statement without seeing the next line, which a TextMate rule cannot; that form
      // is recognised only where the first parameter is `self` (a method) or the name is `new`.
      patterns: [
        {
          // `get area(self) = ...`, `set width(self, v)`
          match: r`^\s*(get|set)\s+(` + ID + r`)(?=\s*\()`,
          captures: {
            1: { name: "storage.type.property.slate" },
            2: { name: "entity.name.function.slate" },
          },
        },
        {
          // An actor's message handler: `on ping(from)`, `async on fetch(url)`.
          match: r`^\s*(?:(async)\s+)?(on)\s+(` + ID + r`)(?=\s*\()`,
          captures: {
            1: { name: "storage.modifier.async.slate" },
            2: { name: "storage.type.handler.slate" },
            3: { name: "entity.name.function.slate" },
          },
        },
        {
          match: r`^\s*(?:(export)\s+)?(?:(async)\s+)?` + NOT_A_NAME + r`([a-z_][A-Za-z0-9_]*)(?=\s*` + TPARAMS + r`\s*` + PARAMS + r`\s*(?:->|=(?!=)|\|(?!\|)))`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "entity.name.function.slate" },
          },
        },
        {
          // A capitalised name -- a component -- is a definition only where an `=` follows (after a
          // result type, if any): `Circle(r) -> ...` on its own is a `match` arm over a variant.
          match: r`^\s*(?:(export)\s+)?(?:(async)\s+)?([A-Z][A-Za-z0-9_]*)(?=\s*` + TPARAMS + r`\s*` + PARAMS + r`\s*(?:->[^=]*)?=(?!=))`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "entity.name.function.slate" },
          },
        },
        {
          match: r`^\s*(?:(export)\s+)?(?:(async)\s+)?(?:(new)|` + NOT_A_NAME + r`(` + ID + r`)(?=\s*` + TPARAMS + r`\s*\(\s*self\b))(?=\s*` + TPARAMS + r`\s*` + PARAMS + r`\s*(?://.*)?$)`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "entity.name.function.constructor.slate" },
            4: { name: "entity.name.function.slate" },
          },
        },
        {
          // `export name(...)` or `async name(...)` with nothing after it: neither word can stand in
          // front of a call, so this is a definition whose body is the indented block below.
          match: r`^\s*(?:(export)\s+(?:(async)\s+)?|(async)\s+)` + NOT_A_NAME + r`(` + ID + r`)(?=\s*` + TPARAMS + r`\s*` + PARAMS + r`\s*(?://.*)?$)`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "storage.modifier.async.slate" },
            4: { name: "entity.name.function.slate" },
          },
        },
        {
          match: r`^\s*(?:(export)\s+)?(?:(async)\s+)?(new)(?=\s*\()`,
          captures: {
            1: { name: "storage.modifier.export.slate" },
            2: { name: "storage.modifier.async.slate" },
            3: { name: "entity.name.function.constructor.slate" },
          },
        },
      ],
    },

    guard: {
      // A guard line under a clause's head: `| n < 0 = "negative"`.
      match: r`^\s*(\|)(?=\s)`,
      captures: { 1: { name: "keyword.operator.guard.slate" } },
    },

    contract: {
      // `require amount > 0`, `ensure result >= 0` at the top of a body.
      match: r`^\s*(require|ensure)\b(?=\s+[^\s=,:)])`,
      captures: { 1: { name: "keyword.control.contract.slate" } },
    },

    "end-marker": {
      // `end if`, `end while`, `end for`, `end loop`, `end <name>` -- `end` is a soft word.
      patterns: [
        {
          match: r`^\s*(end)\s+(if|while|for|loop|match|try)\b(?=\s*(?://.*)?$)`,
          captures: {
            1: { name: "keyword.control.end.slate" },
            2: { name: "keyword.control.end.slate" },
          },
        },
        {
          match: r`^\s*(end)(?:\s+(` + ID + r`))?(?=\s*(?://.*)?$)`,
          captures: {
            1: { name: "keyword.control.end.slate" },
            2: { name: "entity.name.function.slate" },
          },
        },
      ],
    },

    expression: {
      patterns: [
        { include: "#comment" },
        { include: "#element" },
        { include: "#string-interpolated" },
        { include: "#string" },
        { include: "#number" },
        { include: "#label" },
        { include: "#accessor" },
        { include: "#object-key" },
        { include: "#declaration-binding" },
        { include: "#keyword" },
        { include: "#type-word" },
        { include: "#call" },
        { include: "#type-name" },
        { include: "#identifier" },
        { include: "#operator" },
        { include: "#punctuation" },
      ],
    },

    identifier: {
      match: r`(?<![.\w])[a-z_][A-Za-z0-9_]*\b`,
      name: "variable.other.readwrite.slate",
    },

    "brace-block": {
      // An ordinary `{ ... }`, balanced so that the `}` of an object literal inside a hole is not
      // taken for the one closing the hole.
      begin: r`\{`,
      beginCaptures: { 0: { name: "punctuation.definition.block.begin.slate" } },
      end: r`\}`,
      endCaptures: { 0: { name: "punctuation.definition.block.end.slate" } },
      patterns: [{ include: "#brace-block" }, { include: "#statement" }],
    },

    string: {
      // Double-quoted; a newline inside is allowed (`read_quoted`), so the string runs to its quote.
      begin: r`"`,
      beginCaptures: { 0: { name: "punctuation.definition.string.begin.slate" } },
      end: r`"`,
      endCaptures: { 0: { name: "punctuation.definition.string.end.slate" } },
      name: "string.quoted.double.slate",
      patterns: [{ include: "#escape" }],
    },

    "string-interpolated": {
      // `s"${w} by ${h}"`, `s"$w by $h"`, `s"$$"`. The `s` is a word directly followed by a quote, so
      // it is an ordinary name everywhere a quote does not follow.
      begin: r`(?<![A-Za-z0-9_\-])(s)(")`,
      beginCaptures: {
        1: { name: "storage.type.string.slate" },
        2: { name: "punctuation.definition.string.begin.slate" },
      },
      end: r`"`,
      endCaptures: { 0: { name: "punctuation.definition.string.end.slate" } },
      name: "string.interpolated.slate",
      patterns: [
        { include: "#escape" },
        { match: r`\$\$`, name: "constant.character.escape.dollar.slate" },
        {
          begin: r`\$\{`,
          beginCaptures: { 0: { name: "punctuation.definition.template-expression.begin.slate" } },
          end: r`\}`,
          endCaptures: { 0: { name: "punctuation.definition.template-expression.end.slate" } },
          name: "meta.template.expression.slate",
          contentName: "meta.embedded.line.slate",
          patterns: [{ include: "#brace-block" }, { include: "#statement" }],
        },
        {
          match: r`(\$)(` + ID + r`)`,
          name: "meta.template.expression.slate",
          captures: {
            1: { name: "punctuation.definition.template-expression.begin.slate" },
            2: { name: "variable.other.readwrite.slate" },
          },
        },
      ],
    },

    escape: {
      patterns: [
        {
          // `read_escape` in sh.sysl.parsing: the C family's set, `\x`, `\u{...}`, `\uHHHH`, `\UHHHHHHHH`.
          match: r`\\(?:[ntr0abfve\\"'` + "`" + r`/]|x[0-9A-Fa-f]{2}|u\{[0-9A-Fa-f]+\}|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})`,
          name: "constant.character.escape.slate",
        },
        { match: r`\\.`, name: "invalid.illegal.escape.slate" },
      ],
    },

    number: {
      patterns: [
        { match: r`\b0[xX][0-9A-Fa-f_]+\b`, name: "constant.numeric.hex.slate" },
        { match: r`\b0[bB][01_]+\b`, name: "constant.numeric.binary.slate" },
        { match: r`\b0[oO][0-7_]+\b`, name: "constant.numeric.octal.slate" },
        // A real needs a digit after its point, so `1..10` is two integers and a range.
        { match: r`\b[0-9][0-9_]*(?:\.[0-9][0-9_]*(?:[eE][+\-]?[0-9][0-9_]*)?|[eE][+\-]?[0-9][0-9_]*)\b`, name: "constant.numeric.decimal.real.slate" },
        { match: r`\b[0-9][0-9_]*\b`, name: "constant.numeric.decimal.slate" },
      ],
    },

    label: {
      // `'outer` -- the name a loop carries, and `break 'outer`.
      match: r`(')(` + ID + r`)`,
      name: "entity.name.label.slate",
      captures: { 1: { name: "punctuation.definition.label.slate" } },
    },

    accessor: {
      // A keyword may name a field, so `.if` and `?.match` are properties, not keywords.
      patterns: [
        {
          match: r`(\?\.|(?<!\.)\.)(?!\.)\s*(` + ID + r`)(?=\s*\()`,
          captures: {
            1: { name: "punctuation.accessor.slate" },
            2: { name: "entity.name.function.member.slate" },
          },
        },
        {
          match: r`(\?\.|(?<!\.)\.)(?!\.)\s*(` + ID + r`)`,
          captures: {
            1: { name: "punctuation.accessor.slate" },
            2: { name: "variable.other.property.slate" },
          },
        },
      ],
    },

    "object-key": {
      // `{ with: 1, if: 2 }` -- a key, keyword or not, before a `:`; also a named argument or an
      // annotated parameter, which the lexer cannot tell apart from a key either.
      match: r`(?:(?<=[{,(])|^)\s*(` + ID + r`)(\?)?(?=\s*:(?!:))`,
      captures: {
        1: { name: "variable.other.property.key.slate" },
        2: { name: "keyword.operator.optional.slate" },
      },
    },

    "declaration-binding": {
      match: r`\b(val|var)\b(?:\s+(` + ID + r`))?`,
      captures: {
        1: { name: "storage.type.slate" },
        2: { name: "variable.other.declaration.slate" },
      },
    },

    keyword: {
      patterns: [
        { match: r`\b(?:` + KW_CONDITIONAL.join("|") + r`)\b`, name: "keyword.control.conditional.slate" },
        { match: r`\b(?:` + KW_LOOP.join("|") + r`)\b`, name: "keyword.control.loop.slate" },
        { match: r`\b(?:` + KW_FLOW.join("|") + r`)\b`, name: "keyword.control.flow.slate" },
        { match: r`\b(?:import)\b`, name: "keyword.control.import.slate" },
        { match: r`\b(?:export)\b`, name: "storage.modifier.export.slate" },
        { match: r`\b(?:async)\b`, name: "storage.modifier.async.slate" },
        { match: r`\b(is)\s+(not)\b`, captures: { 1: { name: "keyword.operator.expression.is.slate" }, 2: { name: "keyword.operator.expression.not.slate" } } },
        { match: r`\b(?:is|with)\b`, name: "keyword.operator.expression.slate" },
        { match: r`\b(?:true|false)\b`, name: "constant.language.boolean.slate" },
        { match: r`\b(?:null|undefined)\b`, name: "constant.language.null.slate" },
        { match: r`\bself\b`, name: "variable.language.self.slate" },
        // `0..<10 by 2` -- `by` is soft: a word only between two operands.
        { match: r`(?<=[A-Za-z0-9_)\]]\s)by(?=\s+[A-Za-z0-9_(\-])`, name: "keyword.operator.expression.by.slate" },
      ],
    },

    "type-word": {
      patterns: [
        {
          // `array of T`, `object of T`
          match: r`(?<![.\w])(array|object)\s+(of)\b`,
          captures: {
            1: { name: "support.type.primitive.slate" },
            2: { name: "keyword.operator.expression.of.slate" },
          },
        },
        {
          // The kind words that are never also a builtin's name. Not keywords: an ordinary name in
          // expression position, so not where a call, a key or a binding follows.
          match: r`(?<![.\w])(?:any|boolean|integer|real|number|string|bytes|array|object|function)\b(?!\s*(?:\(|:(?!:)))`,
          name: "support.type.primitive.slate",
        },
      ],
    },

    call: {
      match: r`(?<![.\w])([a-z_][A-Za-z0-9_]*)(?=\s*\()`,
      captures: { 1: { name: "entity.name.function.call.slate" } },
    },

    "type-name": {
      // A capitalised name: a class, a `type`, a `data` type or one of its variants, a component.
      match: r`(?<![.\w])[A-Z][A-Za-z0-9_]*\b`,
      name: "entity.name.type.slate",
    },

    operator: {
      patterns: [
        { match: r`->`, name: "storage.type.function.arrow.slate" },
        { match: r`\.\.\.`, name: "keyword.operator.spread.slate" },
        { match: r`\.\.<|\.\.`, name: "keyword.operator.range.slate" },
        { match: r`<<=|>>=|\?\?=|&&=|\|\|=|\+=|-=|\*=|/=|\\=|%=|&=|\|=|\^=`, name: "keyword.operator.assignment.compound.slate" },
        { match: r`==|!=|<=|>=`, name: "keyword.operator.comparison.slate" },
        { match: r`&&|\|\||\?\?|!`, name: "keyword.operator.logical.slate" },
        { match: r`\?\.`, name: "punctuation.accessor.optional.slate" },
        { match: r`\+\+|--`, name: "keyword.operator.increment.slate" },
        { match: r`<<|>>|&|\||\^|~`, name: "keyword.operator.bitwise.slate" },
        { match: r`<|>`, name: "keyword.operator.comparison.slate" },
        { match: r`=`, name: "keyword.operator.assignment.slate" },
        { match: r`[+\-*/\\%]`, name: "keyword.operator.arithmetic.slate" },
        { match: r`\?`, name: "keyword.operator.optional.slate" },
        { match: r`@`, name: "keyword.operator.at.slate" },
      ],
    },

    punctuation: {
      patterns: [
        { match: ",", name: "punctuation.separator.comma.slate" },
        { match: ";", name: "punctuation.separator.semicolon.slate" },
        { match: ":", name: "punctuation.separator.colon.slate" },
        { match: r`\.`, name: "punctuation.accessor.slate" },
        { match: r`[()]`, name: "meta.brace.round.slate" },
        { match: r`[\[\]]`, name: "meta.brace.square.slate" },
        { match: r`[{}]`, name: "meta.brace.curly.slate" },
      ],
    },

    // ---- elements (slx) ---------------------------------------------------------------------

    element: {
      begin: ELEMENT_AFTER + r`\s*(?=<(?:[A-Za-z_]|>))`,
      name: "meta.tag.slate",
      ...elementBody,
    },

    "element-child": {
      // Inside an element's children a `<` always begins a tag.
      begin: r`(?=<(?:[A-Za-z_]|>))`,
      name: "meta.tag.slate",
      ...elementBody,
    },

    "element-tag-open": {
      begin: r`(<)` + TAG_NAME + `?`,
      beginCaptures: {
        1: { name: "punctuation.definition.tag.begin.slate" },
        2: { name: "entity.name.tag.slate" },
        3: { name: "support.class.component.slate" },
      },
      end: r`(?=/?>)`,
      name: "meta.tag.attributes.slate",
      patterns: [
        { include: "#string-interpolated" },
        { include: "#string" },
        { include: "#element-hole" },
        { match: r`[A-Za-z_][A-Za-z0-9_\-]*`, name: "entity.other.attribute-name.slate" },
        { match: "=", name: "keyword.operator.assignment.slate" },
      ],
    },

    "element-children": {
      begin: r`(>)`,
      beginCaptures: { 1: { name: "punctuation.definition.tag.end.slate" } },
      end: r`(?=</)`,
      contentName: "meta.jsx.children.slate",
      // Between the tags a space is a character, `//` is not a comment and a newline is not a line
      // ending: what is here is text, an element, or a hole.
      patterns: [{ include: "#element-child" }, { include: "#element-hole" }],
    },

    "element-hole": {
      begin: r`\{`,
      beginCaptures: { 0: { name: "punctuation.section.embedded.begin.slate" } },
      end: r`\}`,
      endCaptures: { 0: { name: "punctuation.section.embedded.end.slate" } },
      name: "meta.embedded.expression.slate",
      patterns: [{ include: "#brace-block" }, { include: "#statement" }],
    },
  },
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

writeFileSync(join(root, "syntaxes", "slate.tmLanguage.json"), JSON.stringify(grammar, null, 2) + "\n")
