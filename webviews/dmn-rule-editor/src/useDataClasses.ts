import type { InscriptionContext, Variable } from '@axonivy/process-editor-inscription-protocol';
import { useQueries } from '@tanstack/react-query';
import { useClient } from './context/useClient';
import { metaQuery, useMeta } from './context/useMeta';
import type { JavaField, RuleDataClass } from './protocol';
import { usableTypes } from './usable-types';

const NO_PROJECT: InscriptionContext = { app: '', project: '' };

const javaField = (field: Variable): JavaField => ({ name: field.attribute, type: field.type });

/**
 * The data classes of the project and its dependencies, with their fields, and the fields of every type the engine
 * describes, the types of their fields included. The engine knows them once the Java classes are compiled.
 */
export const useDataClasses = (context: InscriptionContext | undefined, supportedTypes: string[]) => {
  const client = useClient();
  const project = context ?? NO_PROJECT;
  const dataClasses = useMeta('meta/scripting/dataClasses', project, { disable: !context });
  const infos = useQueries({
    queries: (dataClasses.data ?? []).map(dataClass =>
      metaQuery(client, 'meta/rest/entityInfo', { context: project, fullQualifiedName: dataClass.fullQualifiedName })
    )
  });
  const loading = dataClasses.isLoading || infos.some(info => info.isLoading);
  const error = dataClasses.error ?? infos.find(info => info.error)?.error;
  const types = new Map(
    infos.flatMap(info => Object.entries(info.data?.types ?? {}).map(([type, fields]) => [type, fields.map(javaField)] as const))
  );
  const isUsable = usableTypes(supportedTypes, types);
  const ruleDataClasses = (dataClasses.data ?? []).map((dataClass, index): RuleDataClass => ({
    fullQualifiedName: dataClass.fullQualifiedName,
    name: dataClass.name,
    namespace: dataClass.packageName,
    fields: (infos[index]?.data?.types[dataClass.fullQualifiedName] ?? []).map(field => ({
      name: field.attribute,
      type: field.type,
      simpleType: field.simpleType,
      supported: isUsable(field.type)
    }))
  }));
  return { loading, error, dataClasses: ruleDataClasses, types };
};
