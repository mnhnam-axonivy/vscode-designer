import { expect, test, vi } from 'vitest';
import { designerApi, setEngine } from './designer-api';

// the connection to the engine is not opened here; its module would open the log of the extension
vi.mock('../engine/ws-client', () => ({ createWebSocket: vi.fn(), toSocketConnection: vi.fn() }));

vi.mock('vscode', () => ({
  EventEmitter: class {
    event = vi.fn();
  },
  l10n: { t: (message: string) => message }
}));

test('knows the data classes of the engine once it runs', async () => {
  await expect(designerApi.dataClasses('/work/designer/demo')).rejects.toThrow('The Axon Ivy Engine is not running yet.');

  setEngine({ websocketUrl: new URL('ws://localhost:8081/~Developer-designer/'), projects: async () => [] });
  await expect(designerApi.dataClasses('/work/designer/demo')).rejects.toThrow('The Axon Ivy Engine does not know the project {0} yet.');
});
