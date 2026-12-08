import { createMessageConnection } from '@axonivy/jsonrpc';
import { l10n } from 'vscode';
import { createWebSocket, toSocketConnection } from '../engine/ws-client';

export type DataClassField = { name: string; type: string; simpleType: string; description: string };

export type DataClass = { name: string; fullQualifiedName: string; packageName: string; path: string; fields: DataClassField[] };

export type ProjectContext = { app: string; project: string };
type DataclassType = Omit<DataClass, 'fields'>;
type Variable = { attribute: string; type: string; simpleType: string; description: string };
type VariableInfo = { variables: Variable[]; types: Record<string, Variable[]> };

export type InscriptionRequest = <T>(method: string, params?: unknown) => Promise<T>;

const INSCRIPTION_ENDPOINT = 'ivy-inscription-lsp';

export const readDataClasses = async (request: InscriptionRequest, context: ProjectContext): Promise<DataClass[]> => {
  const dataClasses = await request<DataclassType[]>('meta/scripting/dataClasses', context);
  return Promise.all(
    dataClasses.map(async ({ name, fullQualifiedName, packageName, path }) => {
      const info = await request<VariableInfo>('meta/rest/entityInfo', { context, fullQualifiedName });
      const fields = (info.types[fullQualifiedName] ?? []).map(({ attribute, type, simpleType, description }) => ({
        name: attribute,
        type,
        simpleType,
        description
      }));
      return { name, fullQualifiedName, packageName, path, fields };
    })
  );
};

const withInscription = async <T>(websocketUrl: URL, run: (request: InscriptionRequest) => Promise<T>) => {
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

export const engineDataClasses = async (websocketUrl: URL | undefined, context: ProjectContext) => {
  if (!websocketUrl) {
    throw new Error(l10n.t('The Axon Ivy Engine is not running yet.'));
  }
  return withInscription(websocketUrl, request => readDataClasses(request, context));
};
