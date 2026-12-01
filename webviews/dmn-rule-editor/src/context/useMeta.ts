import type { InscriptionClient, InscriptionMetaRequestTypes } from '@axonivy/process-editor-inscription-protocol';
import { useQuery } from '@tanstack/react-query';
import { useClient } from './useClient';

type MetaPath = keyof InscriptionMetaRequestTypes;

export const metaQuery = <TMeta extends MetaPath>(client: InscriptionClient, path: TMeta, args: InscriptionMetaRequestTypes[TMeta][0]) => ({
  queryKey: ['meta', path, args],
  queryFn: () => client.meta(path, args)
});

export const useMeta = <TMeta extends MetaPath>(
  path: TMeta,
  args: InscriptionMetaRequestTypes[TMeta][0],
  options?: { disable?: boolean }
) => {
  const client = useClient();
  return useQuery({ ...metaQuery(client, path, args), enabled: !options?.disable });
};
