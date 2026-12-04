import { l10n } from 'vscode';
import { refreshInscriptions } from '../editors/process-editor/inscription-refresh';
import { runningEngine, withInscription, type Engine, type InscriptionRequest } from './inscription-connection';

/** An element of a process, as the inscription knows it. */
type ElementContext = { app: string; project: string; pid: string };

/** The configuration of a program element: its Java class and the values of its editor, by their keys. */
export type ProgramConfig = { javaClass: string; userConfig: Record<string, string>; readonly: boolean };

/** A validation message of an element, e.g. of a value of its editor at the path config.userConfig.<key>. */
export type ValidationMessage = { severity: string; message: string; path: string; code: string };

/** The process data an element reads: the variables, e.g. in, and the fields of every type they lead to. */
export type ProcessData = {
  variables: { attribute: string; type: string; simpleType: string; description: string }[];
  types: Record<string, { attribute: string; type: string; simpleType: string; description: string }[]>;
};

// requests of the inscription server, see @axonivy/process-editor-inscription-protocol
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

/** @returns the configuration of a program element; undefined for another element */
export const readProgramConfig = async (request: InscriptionRequest, element: ElementContext) =>
  programConfigOf(await request<InscriptionData>('data', context(element)));

/**
 * Saves values into the configuration of a program element as it is now: an empty or undefined value removes its key,
 * the other keys keep theirs.
 *
 * @throws for another element, or one that cannot be changed
 */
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

/** The location of the values of a program editor, as its fields complete their scripts. */
const PROGRAM_EDITOR = 'userConfig';

export const readProcessData = (request: InscriptionRequest, element: ElementContext) =>
  request<ProcessData>('meta/scripting/in', { context: context(element), location: PROGRAM_EDITOR });

export const programConfig = (engine: Engine | undefined, element: ElementContext) =>
  withInscription(runningEngine(engine).websocketUrl, request => readProgramConfig(request, element));

/** The inscription views of the open process editors reload the element: the engine does not tell them. */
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
