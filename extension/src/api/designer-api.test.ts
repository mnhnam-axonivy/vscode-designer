import { expect, test, vi } from 'vitest';
import { designerApi, fireSelectedElement, setEngineWebSocketUrl } from './designer-api';

vi.mock('vscode', () => ({
  EventEmitter: class<T> {
    private readonly listeners: ((value: T) => void)[] = [];
    event = (listener: (value: T) => void) => {
      this.listeners.push(listener);
      return { dispose: () => this.listeners.splice(this.listeners.indexOf(listener), 1) };
    };
    fire = (value: T) => this.listeners.forEach(listener => listener(value));
  }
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

test('knows the web socket URL of the engine once it runs', () => {
  expect(designerApi.engineWebSocketUrl()).toBeUndefined();
  setEngineWebSocketUrl(new URL('ws://localhost:8081/~Developer-designer/'));
  expect(designerApi.engineWebSocketUrl()).toBe('ws://localhost:8081/~Developer-designer/');
});
