import type { DataclassType, InscriptionContext, Variable } from '@axonivy/process-editor-inscription-protocol';
import { useQueries } from '@tanstack/react-query';
import { useClient } from './context/useClient';
import { metaQuery, useMeta } from './context/useMeta';
import type { RuleField } from './protocol';

const NO_PROJECT: InscriptionContext = { app: '', project: '' };

const ruleField = (dataClass: DataclassType, field: Variable, supportedTypes: string[]): RuleField => ({
  id: `${dataClass.fullQualifiedName}.${field.attribute}`,
  name: field.attribute,
  dataClass: dataClass.name,
  namespace: dataClass.packageName,
  type: field.type,
  simpleType: field.simpleType,
  supported: supportedTypes.includes(field.type)
});

/** The fields of the data classes of the project and its dependencies. The engine knows them once the Java classes are compiled. */
export const useRuleFields = (context: InscriptionContext | undefined, supportedTypes: string[]) => {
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
  const fields = (dataClasses.data ?? []).flatMap((dataClass, index) =>
    (infos[index]?.data?.types[dataClass.fullQualifiedName] ?? []).map(field => ruleField(dataClass, field, supportedTypes))
  );
  return { loading, error, fields };
};
