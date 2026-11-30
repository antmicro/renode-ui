import { ACTIONS_MANAGER, getRenodeWSManager } from './store.svelte';

export interface Keybinding {
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  meta: boolean;
  key: string;
  edge: 'pressed' | 'released';
  context?: string;
}

type KeybindingCanonical = string & { readonly _keybinding_canonical_: never };

export class KeyboardManagerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KeyboardManagerError';
  }
}

export function parseKeybinding(binding: string, context?: string): Keybinding | undefined {
  const components = binding.toLowerCase().split('-');
  if (components.length === 0) {
    return;
  }

  const keybinding: Keybinding = {
    ctrl: false,
    shift: false,
    alt: false,
    meta: false,
    edge: 'pressed',
    key: components.pop()!,
    context,
  };

  for (let part of components) {
    switch (part) {
      case 'ctrl':
        keybinding.ctrl = true;
        break;
      case 'alt':
        keybinding.alt = true;
        break;
      case 'shift':
        keybinding.shift = true;
        break;
      case 'meta':
        keybinding.meta = true;
        break;
      default:
        return;
    }
  }

  return keybinding;
}

export function getCanonicalKeybinding(keybinding: Keybinding): KeybindingCanonical {
  const parts = [];
  if (keybinding.ctrl) {
    parts.push('ctrl');
  }
  if (keybinding.shift) {
    parts.push('shift');
  }
  if (keybinding.alt) {
    parts.push('alt');
  }
  if (keybinding.meta) {
    parts.push('meta');
  }
  if (keybinding.key) {
    parts.push(keybinding.key);
  }

  let binding = parts.join('-');
  if (keybinding.context !== undefined) {
    binding = `${binding}#${keybinding.context}`;
  }

  if (keybinding.edge == 'released') {
    binding = `^${binding}`;
  }

  return binding as KeybindingCanonical;
}

export class KeyboardManager {
  public currentKey: Keybinding = $state({
    ctrl: false,
    shift: false,
    alt: false,
    meta: false,
    edge: 'pressed',
    key: '',
  });
  public currentContext: string | undefined = $state();
  private actionHandler: (data: any) => void;
  private bindings: Record<KeybindingCanonical, { data: any; repeating: boolean }> = {};

  constructor(actionHandler: (data: any) => void) {
    this.actionHandler = actionHandler;

    this.registerKeybinding('f11', 'node.maximize');
    this.registerKeybinding('ctrl-enter', 'node.split');
    this.registerKeybinding('ctrl-backspace', 'node.close');

    this.registerKeybinding('ctrl-arrowup', 'node.focus direction:above');
    this.registerKeybinding('ctrl-arrowdown', 'node.focus direction:below');
    this.registerKeybinding('ctrl-arrowleft', 'node.focus direction:left');
    this.registerKeybinding('ctrl-arrowright', 'node.focus direction:right');

    this.registerKeybinding('ctrl-shift-arrowup', 'node.swap direction:above');
    this.registerKeybinding('ctrl-shift-arrowdown', 'node.swap direction:below');
    this.registerKeybinding('ctrl-shift-arrowleft', 'node.swap direction:left');
    this.registerKeybinding('ctrl-shift-arrowright', 'node.swap direction:right');

    this.registerActions();
  }

  public attach(target: HTMLElement): () => void {
    const onKeyDown = (e: Event) => this.onKeyDown(e as KeyboardEvent);
    const onHtermKeyDown = (e: Event) => this.onKeyDown((e as CustomEvent<KeyboardEvent>).detail);
    const onKeyUp = (e: Event) => this.onKeyUp(e as KeyboardEvent);
    const onHtermKeyUp = (e: Event) => this.onKeyUp((e as CustomEvent<KeyboardEvent>).detail);

    target.addEventListener('keydown', onKeyDown, true);
    target.addEventListener('hterm-keydown', onHtermKeyDown, true);
    target.addEventListener('keyup', onKeyUp, true);
    target.addEventListener('hterm-keyup', onHtermKeyUp, true);

    return () => {
      target.removeEventListener('keydown', onKeyDown, true);
      target.removeEventListener('hterm-keydown', onHtermKeyDown, true);
      target.removeEventListener('keyup', onKeyUp, true);
      target.removeEventListener('hterm-keyup', onHtermKeyUp, true);
    };
  }

  public registerKeybinding(binding: string, data: any, context?: string) {
    const keybinding = parseKeybinding(binding, context);
    if (keybinding === undefined) {
      throw new KeyboardManagerError(`'${binding}' is an invalid keybinding`);
    }

    let canonical = getCanonicalKeybinding(keybinding);
    if (this.bindings[canonical] !== undefined) {
      throw new KeyboardManagerError(`Keybinding for '${binding}' is already registered`);
    }

    this.bindings[canonical] = {
      data,
      repeating: false,
    };
  }

  public registerKeybindingInternal(keybinding: Keybinding, data: any, repeating: boolean = false) {
    let canonical = getCanonicalKeybinding(keybinding);
    if (this.bindings[canonical] !== undefined) {
      throw new KeyboardManagerError(`Keybinding for '${canonical}' is already registered`);
    }

    this.bindings[canonical] = {
      data,
      repeating,
    };
  }

  public unregisterKeybinding(binding: string, context: string | undefined) {
    const keybinding = parseKeybinding(binding, context);
    if (keybinding === undefined) {
      throw new KeyboardManagerError(`'${binding}' is an invalid keybinding`);
    }

    let canonical = getCanonicalKeybinding(keybinding);
    if (this.bindings[canonical] === undefined) {
      throw new KeyboardManagerError(`Keybinding for '${binding}' doesn't exist`);
    }

    delete this.bindings[canonical];
  }

  public unregisterKeybindingInternal(keybinding: Keybinding) {
    let canonical = getCanonicalKeybinding(keybinding);
    if (this.bindings[canonical] === undefined) {
      throw new KeyboardManagerError(`Keybinding for '${canonical}' doesn't exist`);
    }

    delete this.bindings[canonical];
  }

  private registerActions(): void {
    const namespace = ACTIONS_MANAGER.registerNamespace('keyboard');

    namespace.registerAction(
      'add-keybinding',
      async ({
        action,
        key,
        ctrl = false,
        shift = false,
        alt = false,
        meta = false,
        edge = 'pressed',
        repeating = false,
        persistent = true,
        context = undefined,
      }: Keybinding & { action: string; repeating: boolean; persistent: boolean }) => {
        const keybinding = {
          key: key.toLowerCase(),
          ctrl,
          shift,
          alt,
          meta,
          edge,
          context,
        };
        this.registerKeybindingInternal(keybinding, action, repeating);

        if (!persistent) {
          const ws = getRenodeWSManager();
          const unregisterOnClear = () => {
            this.unregisterKeybindingInternal(keybinding);
            ws.unregisterClearCommandCallback(unregisterOnClear);
          };
          ws.registerClearCommandCallback(unregisterOnClear);
        }
      },
      { description: 'Register new keybinding' },
    );
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.currentKey = {
      ...this.currentKey,
      ctrl: event.ctrlKey,
      shift: event.shiftKey,
      alt: event.altKey,
      meta: event.metaKey,
      key: event.key.toLowerCase(),
      edge: 'pressed',
    };

    let withContext = getCanonicalKeybinding({ ...this.currentKey, context: this.currentContext });
    let bindingWithContext = this.bindings[withContext];
    if (bindingWithContext !== undefined && (!event.repeat || bindingWithContext.repeating)) {
      this.actionHandler?.(bindingWithContext.data);
      event.preventDefault();
    }

    let withoutContext = getCanonicalKeybinding({ ...this.currentKey, context: undefined });
    let bindingWithoutContext = this.bindings[withoutContext];
    if (bindingWithoutContext !== undefined && (!event.repeat || bindingWithoutContext.repeating)) {
      this.actionHandler?.(bindingWithoutContext.data);
      event.preventDefault();
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    this.currentKey = {
      ...this.currentKey,
      ctrl: event.ctrlKey,
      shift: event.shiftKey,
      alt: event.altKey,
      meta: event.metaKey,
      key: event.key.toLowerCase(),
      edge: 'released',
    };

    let withContext = getCanonicalKeybinding({ ...this.currentKey, context: this.currentContext });
    if (this.bindings[withContext] !== undefined) {
      this.actionHandler?.(this.bindings[withContext].data);
      event.preventDefault();
    }

    let withoutContext = getCanonicalKeybinding({ ...this.currentKey, context: undefined });
    if (this.bindings[withoutContext] !== undefined) {
      this.actionHandler?.(this.bindings[withoutContext].data);
      event.preventDefault();
    }
  }
}
