<script lang="ts">
  interface Props {
    header: string;
    subHeader: string;
    value: boolean;
    color?: string;
  }

  let { header, subHeader, value, color = 'var(--ds-foreground-green)' }: Props = $props();

  let currentColor = $derived((value && color) || undefined);
</script>

<div class="light-container">
  <div class="light-container-left">
    {header} <span class="muted">• {subHeader}</span>
  </div>

  <div class="light-container-right">
    {#if value}
      ON&nbsp;
    {:else}
      OFF
    {/if}
    <div class="light-led" style:background-color={currentColor}></div>
  </div>
</div>

<style>
  .muted {
    color: var(--ds-border-active);
  }

  .light-container {
    display: flex;
    flex-direction: row;
    height: 26px;
    padding: var(--ds-spacing-2-5) var(--ds-spacing-2) var(--ds-spacing-2-5) var(--ds-spacing-5);
    align-items: center;
    justify-content: space-between;

    color: var(--ds-foreground-muted);
    font-family: var(--ds-font-family-sans);
    font-weight: 400;
    font-size: 12px;
    line-height: 1;

    border: 1px solid var(--ds-border);
    background-color: var(--ds-background-secondary);
  }

  .light-container-right {
    font-family: var(--ds-font-family-mono);
  }

  .light-led {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: var(--ds-foreground-muted);
    margin-left: var(--ds-spacing-1);
    transition: background-color 0.2s linear;
  }
</style>
