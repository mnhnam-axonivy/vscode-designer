import { createMessageConnection } from '@axonivy/jsonrpc';
import { l10n } from 'vscode';
import { createWebSocket, toSocketConnection } from '../engine/ws-client';

export type InscriptionRequest = <T>(method: string, params?: unknown) => Promise<T>;

const INSCRIPTION_ENDPOINT = 'ivy-inscription-lsp';
const TIMEOUT_SECONDS = 30;

export const runningEngine = (websocketUrl: URL | undefined) => {
  if (!websocketUrl) {
    throw new Error(l10n.t('The Axon Ivy Engine is not running yet.'));
  }
  return websocketUrl;
};

/** A connection to the inscription server for the requests of run; it fails if the server closes it or does not answer. */
export const withInscription = async <T>(websocketUrl: URL, run: (request: InscriptionRequest) => Promise<T>): Promise<T> => {
  const url = new URL(INSCRIPTION_ENDPOINT, websocketUrl);
  const webSocket = createWebSocket(url);
  let opened = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // vscode-jsonrpc rejects a pending request only when the connection is disposed, not when the socket closes
  const failed = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(l10n.t('The inscription server of the Axon Ivy Engine did not answer within {0} seconds.', TIMEOUT_SECONDS))),
      TIMEOUT_SECONDS * 1000
    );
    const fail = () =>
      reject(
        new Error(
          opened
            ? l10n.t('The inscription server of the Axon Ivy Engine closed the connection.')
            : l10n.t('Cannot connect to the inscription server of the Axon Ivy Engine at {0}.', url.toString())
        )
      );
    webSocket.addEventListener('error', fail, { once: true });
    webSocket.addEventListener('close', fail, { once: true });
  });
  try {
    await Promise.race([new Promise<void>(resolve => webSocket.addEventListener('open', () => resolve(), { once: true })), failed]);
    opened = true;
    const { reader, writer } = toSocketConnection(webSocket);
    const connection = createMessageConnection(reader, writer);
    connection.listen();
    try {
      const request: InscriptionRequest = <R>(method: string, params?: unknown) =>
        params === undefined ? connection.sendRequest<R>(method) : connection.sendRequest<R>(method, params);
      return await Promise.race([connection.sendRequest('initialize').then(() => run(request)), failed]);
    } finally {
      connection.dispose();
    }
  } finally {
    clearTimeout(timer);
    webSocket.close(1000);
  }
};
