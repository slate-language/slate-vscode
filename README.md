# Slate for Visual Studio Code

Editor support for [slate](https://slatelang.dev): `.sl` source files and `.slx` files, which are slate
with JSX-like elements.

![a .sl file](screenshots/slate-sl.png)

![a .slx file](screenshots/slate-slx.png)

## What it does

- **Syntax highlighting** for both extensions, from one TextMate grammar (`source.slate`): comments and
  the `#!` line, strings and every escape, `s"..."` strings with `${...}` and `$name` holes, every number
  form (`0xff`, `0b1011`, `0o17`, `1_000_000`, `2.5e-3`), every keyword, operators, labels (`'outer`),
  definitions (functions, clauses and guards, signatures, methods, `get`/`set`, `new`, actor `on`
  handlers, `@test` functions), `class`, `data`, `type`, `opaque type`, `actor`, `external` and
  `using`, imports with all three kinds of specifier, and elements: tags, components (`<Card>`,
  `<Theme.Provider>`), fragments, attributes, `{...}` holes and spreads, and children text.
- **Editing**: `//` comment toggling, bracket matching and auto-closing, indentation-based folding,
  and indentation on Enter after a line that opens a block (`if`, `else`, `for`, `while`, `loop`,
  `try`, `catch`, `class`, `data`, a definition head, a line ending in `=`, `->` or `match`, an
  opening tag), with a dedent after `return`, `break`, `continue` and `throw`.
- **Snippets** for the common forms: `def`, `defe`, `deft`, `clauses`, `fn`, `class`, `classfrom`,
  `new`, `get`, `data`, `type`, `test`, `testa`, `if`, `ife`, `ifel`, `ift`, `match`, `for`, `fori`,
  `fora`, `while`, `loop`, `try`, `using`, `import`, `imports`, `importall`, `el`, `component`.
- **Commands**, each running in an integrated terminal named "Slate":
  - **Slate: Run File** -- `slate <file>` on the active file (also on the editor title's run menu and
    the explorer's context menu).
  - **Slate: Run Tests** -- `slate test <path>`: the folder or file chosen in the explorer, or else the
    workspace folder holding the active file.

### Settings

| setting | default | |
|---|---|---|
| `slate.path` | `slate` | the `slate` executable the commands start; a bare name is looked up on `PATH` |

## Why one language for both extensions

slate's compiler reads elements in every file -- `.slx` is a name for a reader and says nothing to
the parser (`docs/reference/elements.md`) -- so a `.sl` file may hold an element and a `.slx` file is
ordinary slate everywhere else. Both extensions are the one language `slate` with the one grammar,
which highlights an element wherever the compiler would read one.

## Installing

From the Marketplace: search **Slate Language** in VS Code's Extensions view
(`slatelang.slate-editor`), or

```
code --install-extension slatelang.slate-editor
```

From a release's `.vsix`:

```
code --install-extension slate-editor-0.1.1.vsix
```

or, in VS Code, **Extensions** > **...** > **Install from VSIX...**.

From a clone:

```
npm install
npm run package
code --install-extension slate-editor-<version>.vsix --force
```

## Developing

The grammar is written in `scripts/build-grammar.mjs` and generated into
`syntaxes/slate.tmLanguage.json` (`npm run build:grammar`); edit the script, not the JSON.

```
npm test
```

runs four things:

- **the grammar tests** (`tests/grammar/*.test.sl`, `*.test.slx`) -- scope assertions over snippets
  taken from slate's docs, examples and tests and from lath, mortar, sluice and board, checked by
  `vscode-tmgrammar-test`;
- **the indentation tests** (`tests/indent.test.mjs`) -- which lines open a block and which do not;
- **the leak check** (`scripts/leak-check.mjs`) -- the grammar run over every `.sl` and `.slx` file in
  `../slate/{examples,tests,site}`, `../lath`, `../mortar`, `../sluice` and `../board`, failing on any
  file that ends inside an open region (an unterminated string, element or hole) or holds a string
  open across implausibly many lines. `SLATE_CORPUS=dir1:dir2` checks other directories.

`node scripts/scopes.mjs <file> [from] [to]` prints every token's scopes, which is how a test's
assertions are written. `npm run screenshot` re-renders the two images above with shiki and headless
Chrome.

## License

ISC, as slate is.
