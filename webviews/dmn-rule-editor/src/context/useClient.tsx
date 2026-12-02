import type { InscriptionClient } from '@axonivy/process-editor-inscription-protocol';
import { createContext, type ReactNode, use } from 'react';

const ClientContext = createContext<InscriptionClient | undefined>(undefined);

export const ClientContextProvider = ({ client, children }: { client: InscriptionClient; children: ReactNode }) => (
  <ClientContext value={client}>{children}</ClientContext>
);

export const useClient = () => {
  const client = use(ClientContext);
  if (!client) {
    throw new Error('useClient must be used within a ClientContextProvider');
  }
  return client;
};
