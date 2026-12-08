<script lang="ts">
  import { decrementLoadingTerminalsAmount, getRenodeWSManager } from '$lib/store.svelte';
  import GridStack from '../GridStack.svelte';
  import GridStackItem from '../GridStackItem.svelte';
  import WidgetSlider from '../widgets/WidgetSlider.svelte';
  import WidgetNumber from '../widgets/WidgetNumber.svelte';
  import WidgetRadio from '../widgets/WidgetRadio.svelte';
  import WidgetRadioHorizontal from '../widgets/WidgetRadioHorizontal.svelte';
  import WidgetLight from '../widgets/WidgetLight.svelte';
  import WidgetSwitchInline from '../widgets/WidgetSwitchInline.svelte';
  import { btnNamesToBtns, ledNamesToLeds, machToPeripherals } from './utils';
  import type { Button, LED, Sensor } from './types.svelte';
  import type {
    EventCallback,
    LedStateChangedArgs,
    ButtonStateChangedArgs,
    SensorValue,
  } from 'renode-ws-api';
  import { onMount } from 'svelte';
  import type { DockviewPanelApi } from 'dockview-core';

  interface Props {
    api: DockviewPanelApi;
  }

  const { api }: Props = $props();
  let gridStack: GridStack | null = $state(null);

  function sampleFormatter(sample: SensorValue): string {
    return `${sample.value.toFixed(2)} ${sample.unit}`;
  }

  function formatterFromSample(sample: SensorValue): (number: number) => string {
    return (value) => `${value.toFixed(2)} ${sample.unit}`;
  }

  function getSortedNamedValues(values: Record<string, SensorValue>): [string, SensorValue][] {
    return Object.entries(values).sort(
      ([_, sampleA], [__, sampleB]) => sampleA.value - sampleB.value,
    );
  }

  interface SensorEntry {
    machine: string;
    name: string;
    sensor: Sensor;
  }

  let sensors: SensorEntry[] = $state([]);
  let leds: LED[] = $state([]);
  let buttons: Button[] = $state([]);

  async function updateSensorValues(): Promise<void> {
    const ws = getRenodeWSManager();

    for (let { sensor } of sensors) {
      await sensor.update(ws);
    }
  }

  async function commitSensorValue(
    sensor: Sensor,
    type: 'raw' | 'percent' | 'discrete',
    newValue: unknown,
  ) {
    const ws = getRenodeWSManager();
    await sensor.setValue(ws, type, newValue);
  }

  const ledStateChangedCallback = function ({ machineName, name, value }: LedStateChangedArgs) {
    let led = leds.find((e) => e.name == name && e.machine == machineName);
    if (!led) {
      return;
    }

    led.activated = value;
  };

  const buttonStateChangedCallback = function ({
    machineName,
    name,
    value,
  }: ButtonStateChangedArgs) {
    let button = buttons.find((e) => e.name == name && e.machine == machineName);
    if (!button) {
      return;
    }

    button.active = value;
  };

  const getMachinesSensors = async () => {
    getRenodeWSManager().unregisterLedStateChangedCallback(
      ledStateChangedCallback as EventCallback,
    );

    getRenodeWSManager().unregisterButtonStateChangedCallback(
      buttonStateChangedCallback as EventCallback,
    );

    const machineNames = await getRenodeWSManager().getMachines();
    for (const machine of machineNames) {
      const peripherals = await machToPeripherals(getRenodeWSManager(), machine);
      for (const peripheral of peripherals) {
        // NOTE: Ignore trivial sources
        if (peripheral.name.match(/adc[0-9]*-channel[0-9]+/) !== null) {
          continue;
        }

        sensors.push({
          machine,
          name: peripheral.name.split('.').pop()!,
          sensor: peripheral.sensors[0],
        });
      }

      const availableLeds = await getRenodeWSManager().getLeds(machine);
      leds = [...leds, ...ledNamesToLeds(machine, availableLeds)];

      const availableButtons = await getRenodeWSManager().getButtons(machine);
      buttons = [...buttons, ...btnNamesToBtns(machine, availableButtons)];
    }

    getRenodeWSManager().registerLedStateChangedCallback(ledStateChangedCallback as EventCallback);

    getRenodeWSManager().registerButtonStateChangedCallback(
      buttonStateChangedCallback as EventCallback,
    );

    decrementLoadingTerminalsAmount();
  };

  onMount(() => {
    const updater = setInterval(updateSensorValues, 1000 / 5);
    // NOTE: We assume that each group contains exactly one panel
    api.group.api.setConstraints({ minimumWidth: 300 });
    api.onDidDimensionsChange(() => {
      gridStack?.onResize();
    });

    return () => {
      clearInterval(updater);
    };
  });
</script>

{#await getMachinesSensors()}
  <div class="center">Loading sensors...</div>
{:then}
  <div class="container">
    <GridStack
      bind:this={gridStack}
      mode="compact"
      animate={false}
      cellHeight={36}
      margin={9}
      sizeToContent={true}
      columnOpts={{ columnWidth: 350, columnMax: 4 }}
    >
      {#each sensors as { machine, name, sensor }}
        {#if sensor.capabilities.boundValues}
          <GridStackItem>
            <WidgetSlider
              headerLeft={name}
              subHeaderLeft={machine}
              headerRight={sampleFormatter(sensor.value)}
              minimumValue={sensor.capabilities.boundValues!.minimum.value as number}
              maximumValue={sensor.capabilities.boundValues!.maximum.value as number}
              value={sensor.value.value as number}
              format={formatterFromSample(sensor.value)}
              valueChanged={(value) => commitSensorValue(sensor, 'raw', value)}
            />
          </GridStackItem>
        {:else if sensor.capabilities.namedValues}
          <GridStackItem>
            {const RadioWidget = $derived(
              Object.keys(sensor.capabilities.namedValues).length > 4
                ? WidgetRadio
                : WidgetRadioHorizontal,
            )}

            <RadioWidget
              headerLeft={name}
              subHeaderLeft={machine}
              headerRight={sampleFormatter(sensor.value)}
              value={sensor.discrete!.value as string}
              elements={getSortedNamedValues(sensor.capabilities.namedValues)}
              format={(sample) => sampleFormatter(sample)}
              valueChanged={(value) => commitSensorValue(sensor, 'discrete', value)}
            />
          </GridStackItem>
        {:else}
          {let preventDragging = $state(false)}
          {const callback = (value: unknown) => commitSensorValue(sensor, 'raw', value)}

          <GridStackItem noMove={preventDragging}>
            <WidgetNumber
              headerLeft={name}
              subHeaderLeft={machine}
              headerRight={sampleFormatter(sensor.value)}
              value={sensor.value.value as number}
              precision={2}
              unit={sensor.value.unit}
              bind:editing={preventDragging}
              valueChanged={sensor.capabilities.readOnly ? undefined : callback}
            />
          </GridStackItem>
        {/if}
      {/each}
      {#if leds.length > 0}
        <GridStackItem header="LEDs">
          {#each leds as led}
            <WidgetLight
              header={led.name.split('.').pop()!}
              subHeader={led.machine}
              value={led.activated}
            />
          {/each}
        </GridStackItem>
      {/if}
      {#if buttons.length > 0}
        <GridStackItem header="Buttons">
          {#each buttons as button}
            <WidgetSwitchInline
              header={button.name.split('.').pop()!}
              subHeader={button.machine}
              value={button.active}
            />
          {/each}
        </GridStackItem>
      {/if}
    </GridStack>
  </div>
{/await}

<style>
  .center {
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    height: 100%;
  }

  .container {
    background-color: black;
    padding: 10px;
    height: 100%;
    overflow-y: auto;
  }
</style>
