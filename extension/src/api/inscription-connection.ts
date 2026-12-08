import { createMessageConnection } from '@axonivy/jsonrpc';
import { l10n } from 'vscode';
import type { ProjectBean } from '../engine/api/generated/client';
import { createWebSocket, toSocketConnection } from '../engine/ws-client';

export type Engine = { websocketUrl: URL; projects: () => Promise<ProjectBean[]> };

export type InscriptionRequest = <T>(method: string, params?: unknown) => Promise<T>;

const INSCRIPTION_ENDPOINT = 'ivy-inscription-lsp';

export const runningEngine = (engine: Engine | undefined) => {
  if (!engine) {
    throw new Error(l10n.t('The Axon Ivy Engine is not running yet.'));
  }
  return engine;
};

export const withInscription = async <T>(websocketUrl: URL, run: (request: InscriptionRequest) => Promise<T>) => {
  const url = new URL(INSCRIPTION_ENDPOINT, websocketUrl);
  const webSocket = createWebSocket(url);
  await new Promise<void>((resolve, reject) => {
    webSocket.addEventListener('open', () => resolve(), { once: true });
    webSocket.addEventListener(
      'error',
      () => reject(new Error(l10n.t('Cannot connect to the inscription server of the Axon Ivy Engine at {0}.', url.toString()))),
      { once: true }
    );
  });
  const { reader, writer } = toSocketConnection(webSocket);
  const connection = createMessageConnection(reader, writer);
  connection.listen();
  try {
    await connection.sendRequest('initialize');
    return await run(<R>(method: string, params?: unknown) =>
      params === undefined ? connection.sendRequest<R>(method) : connection.sendRequest<R>(method, params)
    );
  } finally {
    connection.dispose();
    webSocket.close(1000);
  }
};
