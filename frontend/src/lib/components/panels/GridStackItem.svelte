<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import '$lib/aesir/src/styles/aesir-global.css';

  import { getGridStackContext } from './context';
  import type { GridItemHTMLElement, GridStackWidget } from 'gridstack';

  let element: HTMLElement | null = $state(null);
  let gridElement: GridItemHTMLElement | null = null;

  type Props = Omit<GridStackWidget, 'content'> & { children?: Snippet; header?: string };

  let { children, header, ...options }: Props = $props();
  const context = getGridStackContext();

  $effect(() => {
    if (context.grid && element && !gridElement) {
      gridElement = context.grid.makeWidget(element, { ...options });
    }
  });

  $effect(() => {
    if (context.grid && gridElement) {
      context.grid.update(gridElement, options);
    }
  });

  onDestroy(() => {
    if (context.grid && gridElement) {
      context.grid.removeWidget(gridElement, false, false);
      gridElement = null;
    }
  });
</script>

<div class="grid-stack-item" bind:this={element}>
  <div class="grid-stack-item-content">
    <div class="container {header ? 'content-group' : 'content-standalone'}">
      {#if header}
        <div class="header" title={header}>
          <span class="header-text">{header}</span>
        </div>
      {/if}
      <div class="content">
        {@render children?.()}
      </div>
    </div>
  </div>
</div>

<style>
  :global(.grid-stack-item > .ui-resizable-se) {
    transform: rotate(-90deg) !important;
    margin-right: 4px;
  }

  .grid-stack-item-content {
    border: 1px solid var(--ds-border);
  }

  .container {
    display: flex;
    flex-direction: column;
    min-height: 100%;
  }

  .header {
    display: flex;
    color: #ebebeb;
    height: 36px;
    min-height: 36px;
    padding: 0 20px;
    font-family: 'Inter';
    font-size: var(--ds-font-size-m);
    font-weight: bold;
    font-weight: 700;
    align-items: center;
    line-height: 1;
  }

  .header-text {
    text-wrap: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  .content-group > .content {
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .content-standalone > .content {
    padding: 10px 20px;
  }

  .content {
    flex: 1;
  }

  .content-group {
    color: #a1a1a1;
    background-color: #000000;
  }

  .content-standalone {
    color: #ebebeb;
    background-color: var(--ds-background-secondary);
  }
</style>
