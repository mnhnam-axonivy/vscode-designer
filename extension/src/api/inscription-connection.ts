import { createMessageConnection } from '@axonivy/jsonrpc';
import type { InscriptionRequestTypes } from '@axonivy/process-editor-inscription-protocol';
import { l10n } from 'vscode';
import { createWebSocket, toSocketConnection } from '../engine/ws-client';

type Method = keyof InscriptionRequestTypes & string;

/** A request of the inscription server, typed as the protocol of the process editor types it. */
export type InscriptionRequest = <M extends Method>(
  method: M,
  params: InscriptionRequestTypes[M][0]
) => Promise<InscriptionRequestTypes[M][1]>;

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
      const request: InscriptionRequest = <M extends Method>(method: M, params: InscriptionRequestTypes[M][0]) =>
        connection.sendRequest<InscriptionRequestTypes[M][1]>(method, params);
      return await Promise.race([connection.sendRequest('initialize').then(() => run(request)), failed]);
    } finally {
      connection.dispose();
    }
  } finally {
    clearTimeout(timer);
    webSocket.close(1000);
  }
};
