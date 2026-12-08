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

<div class="radio-container">
  <div class="radio-header">
    <div class="radio-header-left">
      {headerLeft} <span class="muted">• {subHeaderLeft}</span>
    </div>
    <div class="radio-header-right">{headerRight}</div>
  </div>
  <div class="radio-content" role="radiogroup">
    {#each elements as [element, sample]}
      <div class="radio-option">
        <button
          class="radio-option-button {value == element && 'active'}"
          aria-label={element}
          role="radio"
          aria-checked={value == element}
          tabindex="0"
          onclick={() => changeValue(element)}
        ></button>
        <div class="radio-option-label">
          {element} <span class="emphasis">⋅ {format?.(sample) ?? 'n/a'}</span>
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  @property --progress {
    syntax: '<percentage>';
    inherits: true;
    initial-value: 50%;
  }

  button {
    all: unset;
  }

  .muted {
    color: var(--ds-border-active);
  }

  .emphasis {
    color: var(--ds-emphasis);
  }

  .radio-container {
    font-family: var(--ds-font-family-sans);
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .radio-header {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 400;
    width: 100%;
    line-height: 1;
  }

  .radio-header-left {
    color: var(--ds-foreground-muted);
  }

  .radio-header-right {
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
  }

  .radio-content {
    display: flex;
    flex-direction: column;
    gap: var(--ds-spacing-2-5);
  }

  .radio-option {
    display: flex;
    gap: var(--ds-spacing-2);
    padding: 3px 0;

    font-family: var(--ds-font-family-sans);
    font-size: var(--ds-font-size-xs);
    line-height: var(--ds-font-line-height-xs);
  }

  .radio-option-button {
    width: 18px;
    height: 18px;
    border: 1px solid var(--ds-border);
    border-radius: 50%;
    background: var(--ds-background-secondary);
    cursor: pointer;
    transition: border-color 0.1s linear;
  }

  .radio-option-button.active {
    border-color: var(--ds-emphasis-blue);
    background: radial-gradient(
      circle,
      var(--ds-emphasis-blue) 0,
      var(--ds-emphasis-blue) 4px,
      var(--ds-background-secondary) 5px,
      var(--ds-background-secondary) 100%
    );
  }

  .radio-option-label {
    color: var(--ds-foreground);
  }
</style>
