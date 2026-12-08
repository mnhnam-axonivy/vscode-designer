import path from 'path';
import { l10n } from 'vscode';
import type { ProjectBean } from '../engine/api/generated/client';
import { runningEngine, withInscription, type Engine, type InscriptionRequest } from './inscription-connection';

export type DataClassField = { name: string; type: string; simpleType: string; description: string };

export type DataClass = { name: string; fullQualifiedName: string; packageName: string; path: string; fields: DataClassField[] };

type InscriptionContext = { app: string; project: string };
type DataclassType = Omit<DataClass, 'fields'>;
type Variable = { attribute: string; type: string; simpleType: string; description: string };
type VariableInfo = { variables: Variable[]; types: Record<string, Variable[]> };

const samePath = (first: string, second: string) => {
  const [one, other] = [path.resolve(first), path.resolve(second)];
  return process.platform === 'win32' ? one.toLowerCase() === other.toLowerCase() : one === other;
};

// ~Developer-demo/Developer-demo/1/invoices: app Developer-demo, project invoices
export const engineProject = (projects: ProjectBean[], projectDirectory: string): InscriptionContext | undefined => {
  const project = projects.find(candidate => !candidate.id.isIar && samePath(candidate.projectDirectory, projectDirectory));
  const app = project?.id.id.split('/')[1];
  return project && app ? { app, project: project.id.project } : undefined;
};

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

export const engineDataClasses = async (engine: Engine | undefined, projectDirectory: string) => {
  const running = runningEngine(engine);
  const context = engineProject(await running.projects(), projectDirectory);
  if (!context) {
    throw new Error(l10n.t('The Axon Ivy Engine does not know the project {0} yet.', projectDirectory));
  }
  return withInscription(running.websocketUrl, request => readDataClasses(request, context));
};
