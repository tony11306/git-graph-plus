<script lang="ts">
  import { onDestroy } from 'svelte';
  import { t } from '../../lib/i18n/index.svelte';
  import { separatorKeyValue } from '../../lib/separator-keys';
  import { BOTTOM_PANEL_MAX_RATIO, BOTTOM_PANEL_MIN_RATIO, uiStore } from '../../lib/stores/ui.svelte';
  import { trackDrag } from '../../lib/utils/drag';

  // Between the graph and the details panel to its right.

  /** Whether a drag is in progress. */
  let { resizing = $bindable() }: { resizing: boolean } = $props();

  // Draggable resize handle - track active listeners for cleanup
  let resizeCleanup: (() => void) | null = null;

  function startResize(e: MouseEvent) {
    e.preventDefault();
    resizing = true;
    const startRatio = uiStore.bottomPanelRatio;
    const container = (e.currentTarget as HTMLElement).parentElement;
    const containerWidth = container?.clientWidth || window.innerWidth;
    resizeCleanup = trackDrag(e, dx => {
      const nextRatio = startRatio - dx / containerWidth;
      uiStore.bottomPanelRatio = Math.max(BOTTOM_PANEL_MIN_RATIO, Math.min(BOTTOM_PANEL_MAX_RATIO, nextRatio));
    }, {
      onEnd: () => {
        resizing = false;
        resizeCleanup = null;
      },
    });
  }

  function handleResizeKey(e: KeyboardEvent) {
    const next = separatorKeyValue(e, {
      value: uiStore.bottomPanelRatio, min: BOTTOM_PANEL_MIN_RATIO, max: BOTTOM_PANEL_MAX_RATIO, step: 0.05, increase: 'ArrowLeft',
    });
    if (next !== null) uiStore.bottomPanelRatio = next;
  }

  onDestroy(() => { resizeCleanup?.(); });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
<div
  class="resize-handle-v"
  role="separator"
  tabindex="0"
  aria-orientation="vertical"
  aria-label={t('details.resizePanel')}
  aria-valuenow={Math.round(uiStore.bottomPanelRatio * 100)}
  aria-valuemin={Math.round(BOTTOM_PANEL_MIN_RATIO * 100)}
  aria-valuemax={Math.round(BOTTOM_PANEL_MAX_RATIO * 100)}
  onmousedown={startResize}
  onkeydown={handleResizeKey}
>
  <div class="resize-handle-line motion-moves"></div>
</div>

<style>
  .resize-handle-v {
    width: 0.9rem;
    cursor: ew-resize;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .resize-handle-line {
    width: 0.3rem;
    height: 4rem;
    border-radius: var(--radius-pill);
    background: var(--fill-strong);
    transition: background var(--motion-hover), height var(--motion-hover);
  }

  .resize-handle-v:focus-visible { outline: none; }

  .resize-handle-v:focus-visible .resize-handle-line,
  .resize-handle-v:hover .resize-handle-line {
    background: var(--vscode-focusBorder, #007fd4);
    height: 7.2rem;
  }
</style>
