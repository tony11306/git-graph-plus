import { beforeEach, describe, expect, it, vi } from 'vitest';

const V = vi.hoisted(() => ({ provider: null as null | { resolveWebviewView(view: unknown): Promise<void> } }));
vi.mock('vscode', () => ({
  window: { registerWebviewViewProvider: (_id: string, p: typeof V.provider) => { V.provider = p; return { dispose() {} }; } },
}));
vi.mock('../MainPanel', () => ({ MainPanel: { graphViewId: 'gitGraphPlus.panelGraph' } }));

import type { GraphHost } from '../MainPanel';
import { registerGraphView } from '../graph-view';

function makeView() {
  const listeners = { visibility: [] as Array<() => unknown>, dispose: [] as Array<() => unknown> };
  const on = (list: Array<() => unknown>) => (cb: () => unknown) => {
    list.push(cb);
    return { dispose: () => { list.splice(list.indexOf(cb), 1); } };
  };
  return {
    listeners,
    view: { visible: true, webview: { html: '' }, show: vi.fn(), onDidDispose: on(listeners.dispose), onDidChangeVisibility: on(listeners.visibility) },
  };
}

const show = vi.fn<(host: GraphHost) => void>();
beforeEach(() => { show.mockReset(); });

describe('the graph in the bottom panel', () => {
  it('is shown as a host that reveals the view', async () => {
    const { view } = makeView();
    registerGraphView(async () => true, show, 'no git');
    await V.provider!.resolveWebviewView(view);
    const [host] = show.mock.calls[0];
    host.reveal(undefined, false);
    expect(view.show).toHaveBeenCalledWith(false);
    view.visible = false;
    expect(host.visible).toBe(false);
  });

  it('says that git is missing, and tries again when shown the next time', async () => {
    const { view, listeners } = makeView();
    let git = false;
    registerGraphView(async () => git, show, 'no git');
    await V.provider!.resolveWebviewView(view);
    expect(view.webview.html).toContain('no git');
    expect(show).not.toHaveBeenCalled();
    git = true;
    await Promise.all(listeners.visibility.map(cb => cb()));
    expect(show).toHaveBeenCalledTimes(1);
    expect(listeners.visibility).toEqual([]);
  });

  it('is not made for a view closed while git was looked for', async () => {
    const { view, listeners } = makeView();
    registerGraphView(async () => { listeners.dispose.forEach(cb => cb()); return true; }, show, 'no git');
    await V.provider!.resolveWebviewView(view);
    expect(show).not.toHaveBeenCalled();
  });
});
