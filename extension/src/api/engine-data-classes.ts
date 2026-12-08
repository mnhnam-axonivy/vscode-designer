import path from 'path';
import type { ProjectBean } from '../engine/api/generated/client';
import { runningEngine, withInscription, type InscriptionRequest } from './inscription-connection';

export type ProjectContext = { app: string; project: string };

export type DataClassField = { name: string; type: string; simpleType: string; description: string };

export type DataClass = { name: string; fullQualifiedName: string; packageName: string; path: string; fields: DataClassField[] };

type DataclassType = Omit<DataClass, 'fields'>;
type Variable = { attribute: string; type: string; simpleType: string; description: string };
type VariableInfo = { variables: Variable[]; types: Record<string, Variable[]> };

const samePath = (first: string, second: string) => {
  const [one, other] = [path.resolve(first), path.resolve(second)];
  return process.platform === 'win32' ? one.toLowerCase() === other.toLowerCase() : one === other;
};

// the engine names the application of a project only in its id, e.g. ~Developer-demo/Developer-demo/1/invoices
export const engineProject = (projects: ProjectBean[], projectDirectory: string): ProjectContext | undefined => {
  const project = projects.find(candidate => !candidate.id.isIar && samePath(candidate.projectDirectory, projectDirectory));
  const app = project?.id.id.split('/')[1];
  return project && app ? { app, project: project.id.name } : undefined;
};

const readDataClasses = async (request: InscriptionRequest, context: ProjectContext): Promise<DataClass[]> => {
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

export const dataClasses = (websocketUrl: URL | undefined, context: ProjectContext) =>
  withInscription(runningEngine(websocketUrl), request => readDataClasses(request, context));
