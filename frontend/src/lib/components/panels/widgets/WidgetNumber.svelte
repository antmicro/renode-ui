<script lang="ts">
  interface Props {
    headerLeft: string;
    subHeaderLeft: string;
    headerRight: string;
    value: number;
    unit: string;
    editing: boolean;
    precision?: number;
    valueChanged?: (currentValue: number) => void | Promise<void>;
  }

  let {
    headerLeft,
    subHeaderLeft,
    headerRight,
    value,
    unit = '',
    editing = $bindable(false),
    precision = 2,
    valueChanged,
  }: Props = $props();

  let element: HTMLElement | null = $state(null);
  let renderedValue: string = $state('');

  const onKeyDown = (e: KeyboardEvent) => {
    const legalKeys = [
      'ArrowLeft',
      'ArrowRight',
      'Backspace',
      'Delete',
      '.',
      '0',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
    ];

    if (legalKeys.includes(e.key)) {
      return;
    }

    if (e.key == 'Enter' || e.key == 'Escape') {
      (e.target as HTMLElement).blur();
      stopEditing(e.key == 'Enter');
    }

    e.preventDefault();
  };

  const startEditing = () => {
    if (!valueChanged || editing) {
      return;
    }

    editing = true;
  };

  const stopEditing = (submit: boolean) => {
    if (!valueChanged || !editing) {
      return;
    }

    if (submit) {
      valueChanged(Number(renderedValue));
    }

    editing = false;
  };

  const unfocusElement = (e: PointerEvent) => {
    if (e.target != element) {
      stopEditing(false);
    }
  };

  $effect(() => {
    if (!editing) {
      renderedValue = value.toFixed(precision);
    }
  });
</script>

<div class="number-container" onpointerup={unfocusElement} role="none">
  <div class="number-header">
    <div class="number-header-left">{headerLeft} <span class="muted">• {subHeaderLeft}</span></div>
    <div class="number-header-right">{headerRight}</div>
  </div>
  <div class="number-content">
    {#if valueChanged}
      <span
        class="number-value"
        contenteditable="plaintext-only"
        bind:this={element}
        bind:textContent={renderedValue}
        role="textbox"
        tabindex="0"
        onkeydown={onKeyDown}
        onpointerdown={startEditing}
        onfocus={startEditing}
      ></span>{unit}
    {:else}
      <span class="number-value">{renderedValue}</span>{unit}
    {/if}
  </div>
</div>

<style>
  .muted {
    color: var(--ds-border-active);
  }

  .number-container {
    font-family: var(--ds-font-family-sans);
    display: flex;
    flex-direction: column;
    gap: 30px;
  }

  .number-header {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 400;
    line-height: 1;
    width: 100%;
  }

  .number-header-left {
    color: var(--ds-foreground-muted);
  }

  .number-header-right {
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
  }

  .number-content {
    display: flex;
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
    font-size: 60px;
    font-weight: 400;
    height: 52px;
    line-height: 100%;
    align-items: center;
  }

  .number-value:focus {
    color: var(--ds-border-hover-green);
  }

  [contenteditable]:focus {
    outline: 0px solid transparent;
  }
</style>
