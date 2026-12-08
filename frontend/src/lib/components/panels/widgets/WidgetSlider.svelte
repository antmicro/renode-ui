<script lang="ts">
  import { type PointerEventHandler } from 'svelte/elements';

  interface Props {
    headerLeft: string;
    subHeaderLeft: string;
    headerRight: string;
    value: number;
    minimumValue: number;
    maximumValue: number;
    forceDisplayMode?: DisplayMode;
    format?: (currentValue: number) => string;
    valueChanged?: (currentValue: number) => void | Promise<void>;
  }

  type DisplayMode = 'absolute' | 'percentage';

  const {
    headerLeft,
    subHeaderLeft,
    headerRight,
    value,
    minimumValue,
    maximumValue,
    forceDisplayMode,
    format,
    valueChanged,
  }: Props = $props();

  // svelte-ignore state_referenced_locally
  let displayMode: DisplayMode = $state(forceDisplayMode ?? 'absolute');
  let draft: number | null = $state(null);
  let gesture = 0;

  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

  const currentValue = $derived(draft ?? clamp(value, minimumValue, maximumValue));
  const percentage = $derived(
    (100 * (currentValue - minimumValue)) / (maximumValue - minimumValue),
  );

  const display = (v: number, percent: number, fallback = `${v}`) =>
    displayMode === 'percentage' ? `${percent.toFixed(0)} %` : (format?.(v) ?? fallback);

  const moveTo = (elem: HTMLElement, pointerX: number) => {
    const { left, width } = elem.getBoundingClientRect();
    const fraction = clamp((pointerX - left) / width, 0, 1);
    draft = minimumValue + fraction * (maximumValue - minimumValue);
  };

  const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture++;
    moveTo(event.currentTarget, event.clientX);
  };

  const onpointermove: PointerEventHandler<HTMLElement> = (event) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      moveTo(event.currentTarget, event.clientX);
    }
  };

  const onlostpointercapture = async () => {
    if (draft === null) return;

    const id = gesture;
    try {
      await valueChanged?.(draft);
    } finally {
      if (id === gesture) {
        draft = null;
      }
    }
  };

  const toggleDisplay = () => {
    if (forceDisplayMode) return;
    displayMode = displayMode == 'absolute' ? 'percentage' : 'absolute';
  };
</script>

<div class="slider-container">
  <div class="slider-header">
    <div class="slider-header-left">{headerLeft} <span class="muted">• {subHeaderLeft}</span></div>
    <div class="slider-header-right">{headerRight}</div>
  </div>
  <div class="slider-content {draft && 'no-transition'}" style:--progress="{percentage}%">
    <div class="slider-value">
      {display(currentValue, percentage, currentValue.toFixed(2))}
    </div>
    <div class="slider-element" role="none" {onpointerdown} {onpointermove} {onlostpointercapture}>
      <div
        class="slider-knob"
        role="slider"
        aria-valuemin={minimumValue}
        aria-valuemax={maximumValue}
        aria-valuenow={currentValue}
        tabindex="0"
      ></div>
    </div>
    <div class="slider-labels">
      <button onclick={toggleDisplay}>
        {display(minimumValue, 0)}
      </button>
      <button onclick={toggleDisplay}>
        {display(maximumValue, 100)}
      </button>
    </div>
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

  .slider-container {
    font-family: var(--ds-font-family-sans);
    font-weight: 400;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .slider-header {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    font-weight: 400;
    width: 100%;
    line-height: 1;
  }

  .slider-header-left {
    color: var(--ds-foreground-muted);
  }

  .slider-header-right {
    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
    font-weight: 400;
  }

  .slider-content {
    --transition-time: 0.2s;

    color: var(--ds-foreground-muted-green);
    font-family: var(--ds-font-family-mono);
    font-size: 40px;
    font-weight: 400;
    padding: 0 18px;
  }

  .slider-content.no-transition {
    --transition-time: 0s;
  }

  .slider-value {
    position: relative;
    width: fit-content;
    pointer-events: none;
    left: var(--progress);
    transform: translateX(-50%) translateY(50%);
    white-space: nowrap;
    text-align: center;
    font-size: 12px;
    color: var(--ds-emphasis-blue);
    transition: --progress ease-out var(--transition-time);
  }

  .slider-element {
    position: relative;

    touch-action: none;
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
    transition: --progress ease-out var(--transition-time);
  }

  .slider-element::before,
  .slider-element::after {
    content: '';
    display: inline-block;
    position: absolute;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background-color: var(--ds-emphasis-blue);
    transform: translateY(-2px) translateX(-50%);
  }

  .slider-element::before {
    left: 0%;
  }

  .slider-element::after {
    left: 100%;
    background-color: var(--ds-surface-active);
  }

  .slider-knob {
    position: absolute;

    top: -8px;
    left: var(--progress);
    border: 3px solid var(--ds-emphasis-blue);
    border-radius: 50%;
    transform: translateX(-50%);

    width: 22px;
    height: 22px;
    background: radial-gradient(
      circle,
      var(--ds-emphasis-blue) 0,
      var(--ds-emphasis-blue) 4px,
      var(--ds-background-secondary) 5px,
      var(--ds-background-secondary) 100%
    );
    cursor: grab;
    transition: --progress ease-out var(--transition-time);
    z-index: 1;
  }

  .slider-labels {
    display: flex;
    justify-content: space-between;
    color: var(--ds-emphasis);
    font-size: 12px;
    line-height: 1;
  }

  .slider-labels :first-child {
    transform: translateX(-50%);
  }

  .slider-labels :last-child {
    transform: translateX(50%);
  }
</style>
