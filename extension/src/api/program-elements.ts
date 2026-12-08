import { l10n } from 'vscode';
import { refreshInscriptions } from '../editors/process-editor/inscription-refresh';
import { runningEngine, withInscription, type Engine, type InscriptionRequest } from './inscription-connection';

type ElementContext = { app: string; project: string; pid: string };

export type ProgramConfig = { javaClass: string; userConfig: Record<string, string>; readonly: boolean };

export type ValidationMessage = { severity: string; message: string; path: string; code: string };

export type ProcessData = {
  variables: { attribute: string; type: string; simpleType: string; description: string }[];
  types: Record<string, { attribute: string; type: string; simpleType: string; description: string }[]>;
};

type ElementData = { config?: { javaClass?: unknown; userConfig?: unknown } } & Record<string, unknown>;
type InscriptionData = { readonly: boolean; data: ElementData };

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

const context = ({ app, project, pid }: ElementContext) => ({ app, project, pid });

export const readProgramConfig = async (request: InscriptionRequest, element: ElementContext) =>
  programConfigOf(await request<InscriptionData>('data', context(element)));

export const writeProgramConfig = async (
  request: InscriptionRequest,
  element: ElementContext,
  values: Record<string, string | undefined>
) => {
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

const PROGRAM_EDITOR = 'userConfig';

export const readProcessData = (request: InscriptionRequest, element: ElementContext) =>
  request<ProcessData>('meta/scripting/in', { context: context(element), location: PROGRAM_EDITOR });

export const programConfig = (engine: Engine | undefined, element: ElementContext) =>
  withInscription(runningEngine(engine).websocketUrl, request => readProgramConfig(request, element));

export const saveProgramConfig = async (
  engine: Engine | undefined,
  element: ElementContext,
  values: Record<string, string | undefined>
) => {
  const messages = await withInscription(runningEngine(engine).websocketUrl, request => writeProgramConfig(request, element, values));
  refreshInscriptions();
  return messages;
};

export const processData = (engine: Engine | undefined, element: ElementContext) =>
  withInscription(runningEngine(engine).websocketUrl, request => readProcessData(request, element));
