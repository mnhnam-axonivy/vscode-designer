import { l10n, TabInputCustom, window, workspace, type Uri } from 'vscode';
import { refreshInscriptions } from '../editors/process-editor/inscription-refresh';
import type { ElementId, ProcessData, ProgramConfig, ValidationMessage } from './designer-api-types';
import { runningEngine, withInscription, type InscriptionRequest } from './inscription-connection';

type ElementData = { config?: { javaClass?: unknown; userConfig?: unknown } } & Record<string, unknown>;
type InscriptionData = { readonly: boolean; data: ElementData };

// see ProcessEditorProvider.viewType
const PROCESS_EDITOR = 'ivy.glspDiagram';
const PROGRAM_EDITOR = 'userConfig';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const programConfigOf = ({ readonly, data }: InscriptionData): ProgramConfig | undefined => {
  const javaClass = data.config?.javaClass;
  const userConfig = data.config?.userConfig;
  if (typeof javaClass !== 'string' || !isRecord(userConfig)) {
    return undefined;
  }
  const values = Object.entries(userConfig).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
  return { javaClass, userConfig: Object.fromEntries(values), readonly };
};

const context = ({ app, project, pid }: ElementId) => ({ app, project, pid });

const processIdOf = async (process: Uri) => {
  try {
    return (JSON.parse(new TextDecoder().decode(await workspace.fs.readFile(process))) as { id?: unknown }).id;
  } catch {
    return undefined;
  }
};

// the engine changes the element in its model of the process only: an editor of the process shows and saves it
const isProcessOpen = async ({ pid }: ElementId) => {
  const processes = window.tabGroups.all
    .flatMap(group => group.tabs)
    .map(tab => tab.input)
    .filter((input): input is TabInputCustom => input instanceof TabInputCustom && input.viewType === PROCESS_EDITOR);
  const processIds = await Promise.all(processes.map(input => processIdOf(input.uri)));
  return processIds.includes(pid.slice(0, pid.indexOf('-')));
};

const readProgramConfig = async (request: InscriptionRequest, element: ElementId) =>
  programConfigOf(await request<InscriptionData>('data', context(element)));

const writeProgramConfig = async (request: InscriptionRequest, element: ElementId, values: Record<string, string | undefined>) => {
  const current = await request<InscriptionData>('data', context(element));
  const config = programConfigOf(current);
  if (!config || current.readonly) {
    throw new Error(l10n.t('The element {0} is not a program element that can be changed.', element.pid));
  }
  const changed = Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1]?.trim()));
  const kept = Object.entries(config.userConfig).filter(([key]) => !(key in values));
  const userConfig = Object.fromEntries([...kept, ...changed]);
  const data = { ...current.data, config: { ...current.data.config, userConfig } };
  return request<ValidationMessage[]>('saveData', { context: context(element), data });
};

export const programConfig = async (websocketUrl: URL | undefined, element: ElementId) =>
  withInscription(runningEngine(websocketUrl), request => readProgramConfig(request, element));

export const updateProgramConfig = async (
  websocketUrl: URL | undefined,
  element: ElementId,
  values: Record<string, string | undefined>
) => {
  const engine = runningEngine(websocketUrl);
  if (!(await isProcessOpen(element))) {
    throw new Error(l10n.t('Open the process of the element {0} in its editor to change the element.', element.pid));
  }
  const messages = await withInscription(engine, request => writeProgramConfig(request, element, values));
  refreshInscriptions();
  return messages;
};

export const processData = async (websocketUrl: URL | undefined, element: ElementId) =>
  withInscription(runningEngine(websocketUrl), request =>
    request<ProcessData>('meta/scripting/in', { context: context(element), location: PROGRAM_EDITOR })
  );
