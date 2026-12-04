import { expect, test, vi } from 'vitest';
import { designerApi, fireSelectedElement, setEngine } from './designer-api';

// the connection to the engine is not opened here; its module would open the log of the extension
vi.mock('../engine/ws-client', () => ({ createWebSocket: vi.fn(), toSocketConnection: vi.fn() }));

vi.mock('vscode', () => ({
  EventEmitter: class<T> {
    private readonly listeners: ((value: T) => void)[] = [];
    event = (listener: (value: T) => void) => {
      this.listeners.push(listener);
      return { dispose: () => this.listeners.splice(this.listeners.indexOf(listener), 1) };
    };
    fire = (value: T) => this.listeners.forEach(listener => listener(value));
  },
  l10n: { t: (message: string) => message }
}));

test('tells other extensions which process element is selected', () => {
  const selected = vi.fn();
  const subscription = designerApi.onDidChangeSelectedElement(selected);
  const element = { app: 'designer', project: 'rule-engine-demo', pid: '19A2B6F8D1C4E3A7-f3', uri: 'file:///InvoicePricing.p.json' };

  fireSelectedElement(element);
  fireSelectedElement(undefined);
  subscription.dispose();
  fireSelectedElement(element);

  expect(selected.mock.calls).toEqual([[element], [undefined]]);
});

test('knows the web socket URL and the data classes of the engine once it runs', async () => {
  expect(designerApi.engineWebSocketUrl()).toBeUndefined();
  await expect(designerApi.dataClasses('/work/designer/demo')).rejects.toThrow('The Axon Ivy Engine is not running yet.');

  setEngine({ websocketUrl: new URL('ws://localhost:8081/~Developer-designer/'), projects: async () => [] });
  expect(designerApi.engineWebSocketUrl()).toBe('ws://localhost:8081/~Developer-designer/');
  await expect(designerApi.dataClasses('/work/designer/demo')).rejects.toThrow('The Axon Ivy Engine does not know the project {0} yet.');
});
