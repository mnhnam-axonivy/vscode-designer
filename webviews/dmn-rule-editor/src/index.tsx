import { InscriptionClientJsonRpc } from '@axonivy/process-editor-inscription-core';
import { ThemeProvider } from '@axonivy/ui-components';
import { type InitializeConnection, initMessenger, toConnection } from '@axonivy/vscode-webview-common';
import '@axonivy/vscode-webview-common/css/colors.css';
import { QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { Messenger, type VsCodeApi } from 'vscode-messenger-webview';
import { ClientContextProvider } from './context/useClient';
import { VscodeMessengerProvider } from './context/useMessenger';
import { DmnRulePage } from './DmnRulePage';
import { initTranslation } from './i18n';
import './index.css';
import { initQueryClient } from './query/query-client';

declare function acquireVsCodeApi(): VsCodeApi;
const messenger = new Messenger(acquireVsCodeApi());

export async function start({ app = '', project = '' }: InitializeConnection) {
  const connection = toConnection(messenger, 'inscriptionWebSocketMessage');
  const client = await InscriptionClientJsonRpc.startClient(connection);
  if (project) {
    await client.initialize();
  }
  const queryClient = initQueryClient();
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element not found');
  }
  initTranslation();
  createRoot(rootElement).render(
    <React.StrictMode>
      <ThemeProvider disabled={true}>
        <VscodeMessengerProvider messenger={messenger}>
          <ClientContextProvider client={client}>
            <QueryClientProvider client={queryClient}>
              <DmnRulePage context={project ? { app, project } : undefined} />
            </QueryClientProvider>
          </ClientContextProvider>
        </VscodeMessengerProvider>
      </ThemeProvider>
    </React.StrictMode>
  );
}

initMessenger(messenger, start);
