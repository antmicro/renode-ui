<script lang="ts">
  interface Props {
    header: string;
    subHeader: string;
    value: boolean;
    valueChanged?: (currentValue: boolean) => void | Promise<void>;
  }

  let { header, subHeader, value, valueChanged }: Props = $props();

  const toggleValue = () => {
    value = !value;
    valueChanged?.(value);
  };
</script>

<div class="switch-inline-container">
  <div class="switch-inline-container-left">
    {header} <span class="muted">• {subHeader}</span>
  </div>

  <div class="switch-inline-container-right">
    <button
      class="switch-inline-switch {value && 'enabled'}"
      aria-label={header}
      onclick={toggleValue}
    >
      <div class="switch-inline-knob {value && 'enabled'}"></div>
    </button>
  </div>
</div>

<style>
  button {
    all: unset;
  }

  .muted {
    color: var(--ds-border-active);
  }

  .switch-inline-container {
    display: flex;
    flex-direction: row;
    height: 26px;
    padding: var(--ds-spacing-2-5) 3px var(--ds-spacing-2-5) var(--ds-spacing-5);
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

  .switch-inline-container-right {
    display: flex;
    font-family: var(--ds-font-family-mono);
    align-items: center;
  }

  .switch-inline-switch {
    display: inline-block;
    width: 32px;
    height: 18px;
    border-radius: 9999px;
    background-color: #262626;
    transition: background-color 0.2s linear;
    cursor: pointer;
  }

  .switch-inline-switch.enabled {
    background-color: var(--ds-emphasis-blue);
  }

  .switch-inline-knob {
    display: inline-block;
    position: relative;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--ds-background-secondary);
    border: 2px solid var(--ds-border);
    transform: translateX(-50%) translateY(50%);
    left: 10px;
    top: -6px;
    transition: left 0.2s ease-out;
  }

  .switch-inline-knob.enabled {
    left: calc(100% - 10px);
    background: radial-gradient(
      circle,
      var(--ds-background-secondary) 0,
      var(--ds-background-secondary) 3px,
      var(--ds-emphasis-blue) 4px,
      var(--ds-emphasis-blue) 100%
    );
    border-color: var(--ds-background-secondary);
  }
</style>
