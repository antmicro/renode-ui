import { createDockview, type AddPanelPositionOptions, type DockviewApi } from 'dockview-core';
import { Panel } from './Panel';
import { Tab } from './Tab';
import {
  RenodeProxySession,
  type EmptyEventCallback,
  type UartOpenedArgs,
  type DisplayOpenedArgs,
  type CanOpenedArgs,
  type SpiOpenedArgs,
  type SensorType,
  Sensor,
  SensorTypeFromString,
  GetSensorSourceValue,
} from 'renode-ws-api';
import {
  ACTIONS_MANAGER,
  getRenodeWSManager,
  incrementLoadingTerminalsAmount,
  openDisplaysManager,
  openPanelsManager,
  openCansManager,
  openSpisManager,
  RENODE_WS_PORT,
  TERMINALS,
  waitForNoTerminalsLoading,
  type PanelType,
} from '$lib/store.svelte';
import { KeyboardManagerError } from '$lib/keyboard.svelte';

const disableNotAllowedOverlay = (dock: DockviewApi) => {
  dock.onWillShowOverlay((e) => {
    if (
      e.options.panel?.id === undefined ||
      (e.getData()?.panelId === e.options.panel.id &&
        //@ts-expect-error e.options property is private
        e.options.group._model._panels.length === 1)
    ) {
      e.preventDefault();
    }
  });
};

export const createDockviewApi = (node: HTMLElement, hideActions: boolean = false) => {
  const dock = createDockview(node, {
    disableFloatingGroups: true,
    createComponent: () => new Panel(),
    createTabComponent: () => new Tab(),
    singleTabMode: 'fullwidth',
    theme: {
      name: 'renode-ui',
      className: 'dockview-theme-renode-ui' + (hideActions ? ' dockview-theme-hide-actions' : ''),
    },
    defaultRenderer: 'always',
  });

  disableNotAllowedOverlay(dock);

  return dock;
};

interface CreatePanelArgs {
  dockview: DockviewApi;
  panelType: PanelType;
  predefinedMachine?: string;
  predefinedPeripheral?: string;
  position?: AddPanelPositionOptions;
  keepFocus?: boolean;
}

const DEFAULT_PANEL_DIRECTION: Partial<Record<PanelType, { direction: string }>> = {
  'Renode Logs': { direction: 'below' },
  UARTs: { direction: 'right' },
  Displays: { direction: 'right' },
  SPI: { direction: 'right' },
  CAN: { direction: 'right' },
};

export const createPanel = async ({
  dockview,
  panelType,
  predefinedMachine,
  predefinedPeripheral,
  position,
  keepFocus = false,
}: CreatePanelArgs) => {
  const panelId = 'panel-' + Math.floor(Math.random() * 10000).toString();

  let currentPanel = dockview.activePanel;

  dockview.addPanel({
    id: panelId,
    component: panelType,
    position: position ?? DEFAULT_PANEL_DIRECTION[panelType],
    tabComponent: 'default',
    params: {
      panelType: panelType,
      predefinedMachine,
      predefinedPeripheral,
    },
  });

  incrementLoadingTerminalsAmount();
  if (keepFocus) {
    currentPanel?.focus();
  }

  openPanelsManager.set(panelId, panelType);
  await waitForNoTerminalsLoading();
};

export const registerWSProxy = async () => {
  const ws = await RenodeProxySession.tryConnect(
    `ws://localhost:${RENODE_WS_PORT.value}/proxy`,
    '',
  );

  return ws;
};

export const createUartAndSensorPanels = async ({
  dockview,
  uartArgs,
}: {
  dockview: DockviewApi;
  uartArgs: UartOpenedArgs;
}) => {
  const openedPanels = new Set(openPanelsManager.values());
  if (!openedPanels.has('Sensors')) {
    await createPanel({
      dockview,
      panelType: 'Sensors',
      predefinedMachine: uartArgs.machineName,
      keepFocus: true,
    });
  }

  await createPanel({
    dockview,
    panelType: 'UARTs',
    predefinedMachine: uartArgs.machineName,
    predefinedPeripheral: uartArgs.name,
  });
};

export const createDisplayPanel = async ({
  dockview,
  displayArgs,
}: {
  dockview: DockviewApi;
  displayArgs: DisplayOpenedArgs;
}) => {
  const displays = openDisplaysManager.get(displayArgs.machineName) ?? [];
  if (!displays.includes(displayArgs.name)) {
    openDisplaysManager.set(displayArgs.machineName, [...displays, displayArgs.name]);
  }
  await createPanel({
    dockview,
    panelType: 'Displays',
    predefinedMachine: displayArgs.machineName,
    predefinedPeripheral: displayArgs.name,
  });
};

export const createCanPanel = async ({
  dockview,
  canArgs,
}: {
  dockview: DockviewApi;
  canArgs: CanOpenedArgs;
}) => {
  openCansManager.add(canArgs.hubName);
  await createPanel({
    dockview,
    panelType: 'CAN',
    predefinedPeripheral: canArgs.hubName,
  });
};

export const createSpiPanel = async ({
  dockview,
  spiArgs,
}: {
  dockview: DockviewApi;
  spiArgs: SpiOpenedArgs;
}) => {
  const spis = openSpisManager.get(spiArgs.machineName) ?? [];
  if (!spis.includes(spiArgs.name)) {
    openSpisManager.set(spiArgs.machineName, [...spis, spiArgs.name]);
  }
  await createPanel({
    dockview,
    panelType: 'SPI',
    predefinedMachine: spiArgs.machineName,
    predefinedPeripheral: spiArgs.name,
  });
};

export const registerWSProxyCallbacks = ({
  dockview,
  onQuit,
  ignoreOpenedEvents,
}: {
  dockview: DockviewApi;
  onQuit?: EmptyEventCallback;
  ignoreOpenedEvents: boolean;
}) => {
  const ws = getRenodeWSManager();

  if (onQuit) {
    ws.registerRenodeQuittedCallback(onQuit);
  }

  ws.registerUICommandCallback((e) => {
    try {
      ACTIONS_MANAGER.resolveAction(e.action, e.arguments);
    } catch (e) {
      if (e instanceof KeyboardManagerError) {
        // Keybinding is invalid or already registered.
        // Do not treat as an error, until there is a mechanism to unregister keybindings.
        console.log(`Ignored error: ${e}`);
      } else {
        throw e;
      }
    }
  });
  ws.registerClearCommandCallback(() => {
    const idsToRemove = [];

    for (const [id, type] of openPanelsManager.entries()) {
      if (
        type === 'UARTs' ||
        type === 'Sensors' ||
        type === 'Displays' ||
        type === 'CAN' ||
        type === 'SPI'
      ) {
        const panel = dockview.getPanel(id);
        if (panel) {
          dockview.removePanel(panel);
          idsToRemove.push(id);
        }
      }
    }

    for (const id of idsToRemove) {
      openPanelsManager.delete(id);
    }

    openDisplaysManager.clear();
    openCansManager.clear();
    openSpisManager.clear();
  });

  ws.registerLedStateChangedCallback(() => {});

  if (ignoreOpenedEvents) {
    ws.registerUartOpenedCallback(() => {});
    ws.registerDisplayOpenedCallback(() => {});
    ws.registerCanOpenedCallback(() => {});
    ws.registerSpiOpenedCallback(() => {});
  } else {
    ws.registerUartOpenedCallback(async (e) =>
      createUartAndSensorPanels({ dockview, uartArgs: e }),
    );
    ws.registerDisplayOpenedCallback(async (e) => createDisplayPanel({ dockview, displayArgs: e }));
    ws.registerCanOpenedCallback(async (e) => createCanPanel({ dockview, canArgs: e }));
    ws.registerSpiOpenedCallback(async (e) => createSpiPanel({ dockview, spiArgs: e }));
  }
};

export const registerWSProxyActions = () => {
  const ws = getRenodeWSManager();

  const sensorsNamespace = ACTIONS_MANAGER.registerNamespace('sensors');

  sensorsNamespace.registerAction(
    'set',
    async ({
      machine,
      peripheral,
      measurand,
      type,
      value,
    }: {
      machine: string;
      peripheral: string;
      measurand: SensorType;
      type: 'raw' | 'percent' | 'discrete';
      value: any;
    }) => {
      const sensor = new Sensor(machine, peripheral, { [measurand]: type });
      const sensorType = SensorTypeFromString(measurand);
      const sensorValue = GetSensorSourceValue(sensorType!, type, value, true);
      ws.setSensorSourceValue(sensor, measurand, type, sensorValue);
    },
    { description: 'Set sensor value' },
  );

  sensorsNamespace.registerAction(
    'set-relative',
    async ({
      machine,
      peripheral,
      measurand,
      type,
      value,
    }: {
      machine: string;
      peripheral: string;
      measurand: SensorType;
      type: 'raw' | 'percent';
      value: number;
    }) => {
      const sensor = new Sensor(machine, peripheral, { [measurand]: type });
      const sensorType = SensorTypeFromString(measurand);
      const sensorValue = GetSensorSourceValue(sensorType!, type, value, true);
      ws.setSensorSourceRelativeValue(sensor, measurand, type, sensorValue);
    },
    { description: 'Change sensor value relatively' },
  );

  const renodeNamespace = ACTIONS_MANAGER.registerNamespace('renode');
  renodeNamespace.registerAction(
    'execute',
    async ({ command }: { command: string }) => {
      ws.execMonitor([command]);
    },
    { description: 'Execute Renode command' },
  );
};

export const focusMonitor = (dockview: DockviewApi) => {
  for (const [id, type] of openPanelsManager.entries()) {
    if (type === 'Monitor') {
      dockview.getPanel(id)?.focus();
    }
  }

  for (const term of TERMINALS.value) {
    if (term.metadata.panelType == 'Monitor') {
      term.focus();
    }
  }
};
