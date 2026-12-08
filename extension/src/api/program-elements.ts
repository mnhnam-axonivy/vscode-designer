import type { InscriptionData } from '@axonivy/process-editor-inscription-protocol';
import type { ElementId, ProgramConfig } from './designer-api-types';
import { runningEngine, withInscription, type InscriptionRequest } from './inscription-connection';

const PROGRAM_EDITOR = 'userConfig';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

// the protocol types the configuration of an element as that of every kind of element: a program element is checked here
const programConfigOf = ({ readonly, data }: InscriptionData): ProgramConfig | undefined => {
  const javaClass: unknown = data.config?.javaClass;
  const userConfig: unknown = data.config?.userConfig;
  if (typeof javaClass !== 'string' || !isRecord(userConfig)) {
    return undefined;
  }
  const values = Object.entries(userConfig).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
  return { javaClass, userConfig: Object.fromEntries(values), readonly };
};

const context = ({ app, project, pid }: ElementId) => ({ app, project, pid });

const readProgramConfig = async (request: InscriptionRequest, element: ElementId) =>
  programConfigOf(await request('data', context(element)));

export const programConfig = async (websocketUrl: URL | undefined, element: ElementId) =>
  withInscription(runningEngine(websocketUrl), request => readProgramConfig(request, element));

export const processData = async (websocketUrl: URL | undefined, element: ElementId) =>
  withInscription(runningEngine(websocketUrl), request =>
    request('meta/scripting/in', { context: context(element), location: PROGRAM_EDITOR })
  );
