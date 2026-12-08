<script lang="ts" generics="T">
  interface Props {
    headerLeft: string;
    subHeaderLeft: string;
    headerRight: string;
    value: string;
    elements: [string, T][];
    format: (currentValue: T) => string;
    valueChanged?: (currentValue: string) => void | Promise<void>;
  }

  let { headerLeft, subHeaderLeft, headerRight, value, elements, format, valueChanged }: Props =
    $props();

  let currentElement: number = $state(0);

  const changeValue = (newValue: string) => {
    value = newValue;
    valueChanged?.(newValue);
  };

  $effect(() => {
    currentElement = elements.findIndex(([name, _]) => name == value);
  });
</script>

<div class="horizontal-radio-container">
  <div class="horizontal-radio-header">
    <div class="horizontal-radio-header-left">
      {headerLeft} <span class="muted">• {subHeaderLeft}</span>
    </div>
    <div class="horizontal-radio-header-right">{headerRight}</div>
  </div>
  <div class="horizontal-radio-content">
    <div
      class="horizontal-radio-bar"
      role="radiogroup"
      style:--no-elements={elements.length}
      style:--element={currentElement}
    >
      {#each elements as [element, sample]}
        <button
          class={['horizontal-radio-element', element == value && 'active']}
          role="radio"
          aria-label={element}
          aria-checked={element == value}
          tabindex="0"
          onclick={() => changeValue(element)}
        >
          <span class="above">{element}</span>
          <span class="below">{format?.(sample) ?? 'n/a'}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  @property --progress {
    syntax: '<percentage>';
    inherits: true;
    initial-value: 50%;
  }

  .muted {
    color: var(--ds-border-active);
  }

  .horizontal-radio-container {
    font-family: var(--ds-font-family-sans);
    display: flex;
    flex-direction: column;
    gap: 34px;
  }

  .horizontal-radio-header {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 400;
    width: 100%;
    line-height: 1;
  }

  .horizontal-radio-header-left {
    color: var(--ds-foreground-muted);
  }

  .horizontal-radio-header-right {
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
  }

  .horizontal-radio-content {
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
    font-size: 40px;
    font-weight: 400;
    padding: 0 10px;
  }

  .horizontal-radio-bar {
    --element: 0;
    --no-elements: 1;
    --progress: calc(100% * var(--element) / (var(--no-elements) - 1));
    transition: --progress ease-out 0.2s;

    display: flex;
    flex-direction: row;
    justify-content: space-between;

    margin: 18px 0;
    height: 8px;
    width: 100%;
    border: 1px solid var(--ds-background-secondary);
    border-radius: 10px;
    background: linear-gradient(
      to right,
      var(--ds-emphasis-blue) var(--progress),
      var(--ds-surface-active) var(--progress)
    );
  }

  .horizontal-radio-element {
    position: relative;

    top: -8px;
    border: 3px solid var(--ds-emphasis);
    border-radius: 50%;

    width: 22px;
    height: 22px;
    background: var(--ds-background-secondary);

    cursor: pointer;
    transition: border-color 0.2s ease-out;
  }

  .horizontal-radio-element:has(~ .active) {
    border-color: var(--ds-emphasis-blue);
  }

  .horizontal-radio-element.active {
    border-color: var(--ds-emphasis-blue);
    background: radial-gradient(
      circle,
      var(--ds-emphasis-blue) 0,
      var(--ds-emphasis-blue) 4px,
      var(--ds-background-secondary) 5px,
      var(--ds-background-secondary) 100%
    );
  }

  .horizontal-radio-element > span {
    display: block;
    position: absolute;
    white-space: nowrap;
    width: fit-content;
    line-height: 1;
    color: var(--ds-emphasis);
    font-size: 12px;
    transform: translateX(-50%);
    left: 50%;
  }

  .horizontal-radio-element.active span {
    color: var(--ds-emphasis-blue);
  }

  .horizontal-radio-element .above {
    top: -24px;
  }

  .horizontal-radio-element .below {
    top: 28px;
  }
</style>
