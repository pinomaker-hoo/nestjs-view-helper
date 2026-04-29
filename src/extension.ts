import * as vscode from "vscode";
import { analyzeProject } from "./analyzer";
import { getWebviewHtml } from "./webview";

export function activate(context: vscode.ExtensionContext) {
  const cmd = vscode.commands.registerCommand("nestMethodView.open", () => {
    const folders = vscode.workspace.workspaceFolders;
    if (!folders || folders.length === 0) {
      vscode.window.showErrorMessage("Open a workspace folder first.");
      return;
    }
    const root = folders[0].uri.fsPath;

    const panel = vscode.window.createWebviewPanel(
      "nestMethodView",
      "NestJS View Helper",
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(context.extensionUri, "node_modules", "cytoscape", "dist"),
        ],
      }
    );

    const cytoscapePath = vscode.Uri.joinPath(
      context.extensionUri,
      "node_modules",
      "cytoscape",
      "dist",
      "cytoscape.min.js"
    );

    const refresh = () => {
      try {
        const result = analyzeProject(root);
        const nonce = makeNonce();
        const cytoscapeUri = panel.webview.asWebviewUri(cytoscapePath).toString();
        panel.webview.html = getWebviewHtml(result, nonce, cytoscapeUri);
        vscode.window.setStatusBarMessage(
          `NestJS View Helper: ${result.classes.length} classes analyzed`,
          3000
        );
      } catch (e: any) {
        vscode.window.showErrorMessage(`Analysis failed: ${e.message}`);
      }
    };

    refresh();

    panel.webview.onDidReceiveMessage((msg) => {
      if (msg.type === "open") {
        const uri = vscode.Uri.file(msg.filePath);
        vscode.workspace.openTextDocument(uri).then((doc) => {
          vscode.window.showTextDocument(doc, {
            selection: new vscode.Range(msg.line - 1, 0, msg.line - 1, 0),
          });
        });
      } else if (msg.type === "refresh") {
        refresh();
      }
    });

    const watcher = vscode.workspace.createFileSystemWatcher("**/*.ts");
    let timer: NodeJS.Timeout | undefined;
    const debounced = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 1000);
    };
    watcher.onDidChange(debounced);
    watcher.onDidCreate(debounced);
    watcher.onDidDelete(debounced);

    panel.onDidDispose(() => watcher.dispose());
  });

  context.subscriptions.push(cmd);
}

export function deactivate() {}

function makeNonce(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
