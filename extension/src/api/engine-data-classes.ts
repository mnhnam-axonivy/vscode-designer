import type { DataclassType } from '@axonivy/process-editor-inscription-protocol';
import { l10n } from 'vscode';
import { isSamePath } from '../base/path-util';
import type { ProjectBean } from '../engine/api/generated/client';
import type { DataClass, ProjectContext } from './designer-api-types';
import { runningEngine, withInscription, type InscriptionRequest } from './inscription-connection';

// meta/rest/entityInfo belongs to the mask of the REST client: not too many of them at the same time
const PARALLEL_REQUESTS = 4;

// the engine names the application of a project only in its id: ~<app>/<app>/<version>/<project>
const PROJECT_ID = /^~([^/]+)\/\1\/[^/]+\/([^/]+)$/;

export const engineProject = (projects: ProjectBean[], projectDirectory: string): ProjectContext | undefined => {
  const project = projects.find(candidate => !candidate.id.isIar && isSamePath(candidate.projectDirectory, projectDirectory));
  if (!project) {
    return undefined;
  }
  const [, app, name] = PROJECT_ID.exec(project.id.id) ?? [];
  if (!app || name !== project.id.name) {
    throw new Error(
      l10n.t('The Axon Ivy Engine names the project {0} {1}: this Designer cannot read its application.', project.id.name, project.id.id)
    );
  }
  return { app, project: project.id.name };
};

const readDataClass = async (
  request: InscriptionRequest,
  context: ProjectContext,
  { name, fullQualifiedName, packageName, path }: DataclassType
): Promise<DataClass> => {
  const info = await request('meta/rest/entityInfo', { context, fullQualifiedName });
  const fields = (info.types[fullQualifiedName] ?? []).map(({ attribute, type, simpleType, description }) => ({
    name: attribute,
    type,
    simpleType,
    description
  }));
  return { name, fullQualifiedName, packageName, path, fields };
};

const readDataClasses = async (request: InscriptionRequest, context: ProjectContext) => {
  const types = await request('meta/scripting/dataClasses', context);
  const dataClasses: DataClass[] = [];
  for (let start = 0; start < types.length; start += PARALLEL_REQUESTS) {
    const batch = types.slice(start, start + PARALLEL_REQUESTS).map(type => readDataClass(request, context, type));
    dataClasses.push(...(await Promise.all(batch)));
  }
  return dataClasses;
};

export const dataClasses = async (websocketUrl: URL | undefined, context: ProjectContext) =>
  withInscription(runningEngine(websocketUrl), request => readDataClasses(request, context));
