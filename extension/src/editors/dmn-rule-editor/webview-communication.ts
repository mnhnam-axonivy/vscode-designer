import { DisposableCollection } from '@eclipse-glsp/vscode-integration';
import path from 'path';
import type { Uri, WebviewPanel } from 'vscode';
import { l10n, workspace } from 'vscode';
import type { Messenger } from 'vscode-messenger';
import type { MessageParticipant, NotificationType, RequestType } from 'vscode-messenger-common';
import { extensionLogOutputChannel } from '../../base/extension-output-channel';
import { IvyEngineManager } from '../../engine/engine-manager';
import { InitializeConnectionRequest, WebviewReadyNotification } from '../notification-helper';
import { WebSocketForwarder } from '../websocket-forwarder';
import { type DmnObject, generateDmn } from './dmn/dmn-generator';
import { dmnTypeOf, SUPPORTED_JAVA_TYPES } from './java-types';

// keep in sync with webviews/dmn-rule-editor/src/protocol.ts
type EngineContext = { app: string; project: string };
type ChosenField = { name: string; type: string };
type ChosenObject = { dataClass: string; fullQualifiedName: string; fields: ChosenField[] };
type Selection = { input: ChosenObject; output: ChosenObject };
const ruleType: RequestType<void, { model: string; supportedTypes: string[] }> = { method: 'dmnRuleEditor/rule' };
const applyType: RequestType<Selection, { error?: string }> = { method: 'dmnRuleEditor/apply' };
const skipType: NotificationType<void> = { method: 'dmnRuleEditor/skip' };
const InscriptionWebSocketMessage: NotificationType<unknown> = { method: 'inscriptionWebSocketMessage' };

export const setupCommunication = (
  websocketUrl: URL,
  messenger: Messenger,
  webviewPanel: WebviewPanel,
  uri: Uri,
  model: string,
  projectDirectory: string
) => {
  const messageParticipant = messenger.registerWebviewPanel(webviewPanel);
  const forwarder = new DmnRuleEditorWebSocketForwarder(websocketUrl, messenger, messageParticipant);
  const fromPage = { sender: messageParticipant };
  const toDispose = new DisposableCollection(
    forwarder,
    messenger.onNotification(
      WebviewReadyNotification,
      async () => {
        // a request to the engine before its connection is open is lost
        const context = (await forwarder.opened) ? await engineContext(projectDirectory) : undefined;
        messenger.sendNotification(InitializeConnectionRequest, messageParticipant, { file: uri.fsPath, ...context });
      },
      fromPage
    ),
    messenger.onRequest(ruleType, () => ({ model, supportedTypes: SUPPORTED_JAVA_TYPES }), fromPage),
    messenger.onRequest(
      applyType,
      async selection => {
        const result = await createDecisionTable(model, uri, selection);
        if (!result.error) {
          // after the answer is sent
          setTimeout(() => webviewPanel.dispose());
        }
        return result;
      },
      fromPage
    ),
    messenger.onNotification(skipType, () => webviewPanel.dispose(), fromPage)
  );
  webviewPanel.onDidDispose(() => toDispose.dispose());
};

/** Forwards the requests of the page to the engine, as for the process editor. Opened tells whether the engine answers. */
class DmnRuleEditorWebSocketForwarder extends WebSocketForwarder {
  private settle?: (open: boolean) => void;
  readonly opened = new Promise<boolean>(resolve => (this.settle = resolve));

  constructor(websocketUrl: URL, messenger: Messenger, messageParticipant: MessageParticipant) {
    super(websocketUrl, 'ivy-inscription-lsp', messenger, messageParticipant, InscriptionWebSocketMessage);
    this.webSocket.addEventListener('error', () => this.settle?.(false));
    this.webSocket.addEventListener('close', () => this.settle?.(false));
  }

  protected override initialize() {
    super.initialize();
    this.settle?.(true);
  }
}

/** The engine names a project by its application and its name: ~Developer-demo/Developer-demo/1/invoices is invoices of Developer-demo. */
const engineContext = async (projectDirectory: string): Promise<EngineContext | undefined> => {
  try {
    const projects = (await IvyEngineManager.instance.projects()) ?? [];
    const project = projects.find(
      candidate => !candidate.id.isIar && path.resolve(candidate.projectDirectory) === path.resolve(projectDirectory)
    );
    const app = project?.id.id.split('/')[1];
    return project && app ? { app, project: project.id.project } : undefined;
  } catch (error) {
    extensionLogOutputChannel.warn(`Cannot find the project ${projectDirectory} in the engine: ${error}`);
    return undefined;
  }
};

/** A field of another type is left out. */
const dmnObject = ({ dataClass, fullQualifiedName, fields }: ChosenObject): DmnObject => ({
  dataClass,
  fullQualifiedName,
  fields: fields.flatMap(field => {
    const type = dmnTypeOf(field.type);
    return type ? [{ name: field.name, type }] : [];
  })
});

const createDecisionTable = async (model: string, uri: Uri, selection: Selection) => {
  const input = dmnObject(selection.input);
  const output = dmnObject(selection.output);
  const withoutFields = [input, output].find(object => object.fields.length === 0);
  if (withoutFields) {
    return { error: l10n.t('{0} has no field of the types String, Number or Boolean.', withoutFields.dataClass) };
  }
  const description = `Created with New DMN Rule. Input: ${input.fullQualifiedName}. Output: ${output.fullQualifiedName}.`;
  await workspace.fs.writeFile(uri, new TextEncoder().encode(generateDmn({ model, input, output, description })));
  return {};
};
