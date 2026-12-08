import { runningEngine, withInscription, type InscriptionRequest } from './inscription-connection';

export type DataClassField = { name: string; type: string; simpleType: string; description: string };

export type DataClass = { name: string; fullQualifiedName: string; packageName: string; path: string; fields: DataClassField[] };

export type ProjectContext = { app: string; project: string };
type DataclassType = Omit<DataClass, 'fields'>;
type Variable = { attribute: string; type: string; simpleType: string; description: string };
type VariableInfo = { variables: Variable[]; types: Record<string, Variable[]> };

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

export const engineDataClasses = (websocketUrl: URL | undefined, context: ProjectContext) =>
  withInscription(runningEngine(websocketUrl), request => readDataClasses(request, context));
