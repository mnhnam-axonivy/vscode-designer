import { createMessageConnection } from '@axonivy/jsonrpc';
import path from 'path';
import { l10n } from 'vscode';
import type { ProjectBean } from '../engine/api/generated/client';
import { createWebSocket, toSocketConnection } from '../engine/ws-client';

/** A field of a data class, its type as the data class editor names it, e.g. String, BigDecimal or List<com.acme.Line>. */
export type DataClassField = { name: string; type: string; simpleType: string; description: string };

/**
 * A data class as the engine compiled it.
 *
 * @param path the .d.json file in its project, e.g. dataclass/com/acme/Invoice.d.json
 */
export type DataClass = { name: string; fullQualifiedName: string; packageName: string; path: string; fields: DataClassField[] };

/** The running engine: the web socket of its editors and its projects. */
export type Engine = { websocketUrl: URL; projects: () => Promise<ProjectBean[]> };

// requests of the inscription server, see @axonivy/process-editor-inscription-protocol
type InscriptionContext = { app: string; project: string };
type DataclassType = Omit<DataClass, 'fields'>;
type Variable = { attribute: string; type: string; simpleType: string; description: string };
type VariableInfo = { variables: Variable[]; types: Record<string, Variable[]> };

/** A request to the inscription server of the engine. */
export type InscriptionRequest = <T>(method: string, params?: unknown) => Promise<T>;

const INSCRIPTION_ENDPOINT = 'ivy-inscription-lsp';

const samePath = (first: string, second: string) => {
  const [one, other] = [path.resolve(first), path.resolve(second)];
  return process.platform === 'win32' ? one.toLowerCase() === other.toLowerCase() : one === other;
};

/** The engine names a project by its application and its name: ~Developer-demo/Developer-demo/1/invoices is invoices of Developer-demo. */
export const engineProject = (projects: ProjectBean[], projectDirectory: string): InscriptionContext | undefined => {
  const project = projects.find(candidate => !candidate.id.isIar && samePath(candidate.projectDirectory, projectDirectory));
  const app = project?.id.id.split('/')[1];
  return project && app ? { app, project: project.id.project } : undefined;
};

/** The data classes of the project and of the projects it requires: a request for the list, then one per data class. */
export const readDataClasses = async (request: InscriptionRequest, context: InscriptionContext): Promise<DataClass[]> => {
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

/** A connection to the inscription server for the requests of one call, as the process editor opens it. */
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

/** @throws while the engine does not run or does not know the project */
export const engineDataClasses = async (engine: Engine | undefined, projectDirectory: string) => {
  if (!engine) {
    throw new Error(l10n.t('The Axon Ivy Engine is not running yet.'));
  }
  const context = engineProject(await engine.projects(), projectDirectory);
  if (!context) {
    throw new Error(l10n.t('The Axon Ivy Engine does not know the project {0} yet.', projectDirectory));
  }
  return withInscription(engine.websocketUrl, request => readDataClasses(request, context));
};
