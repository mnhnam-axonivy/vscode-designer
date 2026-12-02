import type { InscriptionContext, Variable } from '@axonivy/process-editor-inscription-protocol';
import { useQueries } from '@tanstack/react-query';
import { useClient } from './context/useClient';
import { metaQuery, useMeta } from './context/useMeta';
import type { RuleDataClass, RuleField } from './protocol';

const NO_PROJECT: InscriptionContext = { app: '', project: '' };

const ruleField = (field: Variable, supportedTypes: string[]): RuleField => ({
  name: field.attribute,
  type: field.type,
  simpleType: field.simpleType,
  supported: supportedTypes.includes(field.type)
});

/** The data classes of the project and its dependencies, with their fields. The engine knows them once the Java classes are compiled. */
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
  const ruleDataClasses = (dataClasses.data ?? []).map((dataClass, index): RuleDataClass => ({
    fullQualifiedName: dataClass.fullQualifiedName,
    name: dataClass.name,
    namespace: dataClass.packageName,
    fields: (infos[index]?.data?.types[dataClass.fullQualifiedName] ?? []).map(field => ruleField(field, supportedTypes))
  }));
  return { loading, error, dataClasses: ruleDataClasses };
};
