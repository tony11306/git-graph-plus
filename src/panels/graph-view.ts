import * as vscode from 'vscode';
import { MainPanel, type GraphHost } from './MainPanel';

/** A view in the bottom panel, as the editor tab MainPanel otherwise has. */
export function viewAsGraphHost(view: vscode.WebviewView): GraphHost {
  return {
    webview: view.webview,
    get visible() { return view.visible; },
    viewColumn: undefined,
    onDidDispose: view.onDidDispose,
    onDidChangeViewState: listener => view.onDidChangeVisibility(() => listener()),
    reveal: (_column, preserveFocus) => view.show(preserveFocus),
    // VS Code owns the view: only the user closes it.
    dispose: () => {},
  };
}

/**
 * Shows the graph in the bottom panel, next to Terminal and Problems.
 * `ready` resolves to false when git can't run; the view then says so, and
 * tries again the next time it is shown.
 */
export function registerGraphView(ready: () => Promise<boolean>, show: (host: GraphHost) => void, notReady: string): vscode.Disposable {
  return vscode.window.registerWebviewViewProvider(MainPanel.graphViewId, {
    resolveWebviewView: async view => {
      let closed = false;
      view.onDidDispose(() => { closed = true; });
      const start = async (): Promise<boolean> => {
        if (!(await ready())) return false;
        if (!closed) show(viewAsGraphHost(view));
        return true;
      };
      if (await start()) return;
      view.webview.html = `<p>${notReady}</p>`;
      const retry = view.onDidChangeVisibility(async () => {
        if (view.visible && await start()) retry.dispose();
      });
    },
  }, { webviewOptions: { retainContextWhenHidden: true } });
}
