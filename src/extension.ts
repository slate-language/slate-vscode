import * as vscode from "vscode"

const TERMINAL_NAME = "Slate"

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("slate.runFile", (uri?: vscode.Uri) => runFile(uri)),
    vscode.commands.registerCommand("slate.runTests", (uri?: vscode.Uri) => runTests(uri)),
  )
}

export function deactivate(): void {}

// `slate <file>`: the file the command was invoked on (explorer, editor title), else the active one.
async function runFile(uri: vscode.Uri | undefined): Promise<void> {
  const target = uri ?? vscode.window.activeTextEditor?.document.uri
  if (!target || target.scheme !== "file") {
    vscode.window.showErrorMessage("Slate: open a .sl or .slx file to run it.")
    return
  }

  await saveIfOpen(target)
  run([quote(target.fsPath)], dirOf(target))
}

// `slate test <path>`: a folder or file chosen in the explorer, else the workspace folder holding the
// active file, else the first workspace folder.
async function runTests(uri: vscode.Uri | undefined): Promise<void> {
  const active = vscode.window.activeTextEditor?.document.uri
  const folder =
    (active && vscode.workspace.getWorkspaceFolder(active)?.uri) ?? vscode.workspace.workspaceFolders?.[0]?.uri
  const target = uri ?? folder ?? active

  if (!target || target.scheme !== "file") {
    vscode.window.showErrorMessage("Slate: open a folder or a .sl file to run its tests.")
    return
  }

  await vscode.workspace.saveAll(false)

  const cwd = folder?.fsPath ?? dirOf(target)
  run(["test", quote(target.fsPath)], cwd)
}

function run(args: string[], cwd: string): void {
  // Running a program in a folder runs that folder's code, so Restricted Mode keeps the highlighting
  // and refuses this until the folder is trusted.
  if (!vscode.workspace.isTrusted) {
    void vscode.window.showWarningMessage(
      "Slate: this folder is in Restricted Mode, and running it would run its code. Trust the folder to run slate here.",
      "Manage Workspace Trust",
    ).then((choice) => {
      if (choice) void vscode.commands.executeCommand("workbench.trust.manage")
    })
    return
  }

  const exe = vscode.workspace.getConfiguration("slate").get<string>("path") || "slate"
  const line = [quote(exe), ...args].join(" ")

  let terminal = vscode.window.terminals.find((t) => t.name === TERMINAL_NAME && t.exitStatus === undefined)
  if (!terminal) terminal = vscode.window.createTerminal({ name: TERMINAL_NAME, cwd })
  else terminal.sendText(`cd ${quote(cwd)}`)

  terminal.show(true)
  terminal.sendText(line)
}

async function saveIfOpen(uri: vscode.Uri): Promise<void> {
  const doc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString())
  if (doc?.isDirty) await doc.save()
}

function dirOf(uri: vscode.Uri): string {
  return vscode.Uri.joinPath(uri, "..").fsPath
}

// Quotes an argument for the integrated terminal's shell. POSIX shells take single quotes; on Windows
// the default shell is PowerShell, which takes them too (with '' for a quote inside).
function quote(s: string): string {
  if (/^[A-Za-z0-9_\-./:=@%+]+$/.test(s)) return s
  return process.platform === "win32" ? `'${s.replace(/'/g, "''")}'` : `'${s.replace(/'/g, `'\\''`)}'`
}
