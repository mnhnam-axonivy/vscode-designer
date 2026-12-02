import type { ExtensionContext, Uri } from 'vscode';
import { l10n, ViewColumn, window } from 'vscode';
import { messenger } from '../..';
import { executeCommand, registerCommand } from '../../base/commands';
import { createWebViewContent } from '../webview-helper';
import { setupCommunication } from './webview-communication';

export class DmnRuleEditorProvider {
  static readonly viewType = 'ivy.dmnRuleEditor';

  private constructor(
    readonly context: ExtensionContext,
    readonly websocketUrl: URL
  ) {}

  static register(context: ExtensionContext, websocketUrl: URL) {
    const provider = new DmnRuleEditorProvider(context, websocketUrl);
    registerCommand('ivyEditor.openDmnRuleEditor', context, (uri: Uri, model: string, projectDirectory: string) =>
      provider.open(uri, model, projectDirectory)
    );
  }

  private open(uri: Uri, model: string, projectDirectory: string) {
    const webviewPanel = window.createWebviewPanel(DmnRuleEditorProvider.viewType, l10n.t('DMN Rule {0}', model), ViewColumn.Active, {
      enableScripts: true,
      retainContextWhenHidden: true
    });
    setupCommunication(this.websocketUrl, messenger, webviewPanel, uri, model, projectDirectory);
    // the rule file opens once its inputs and outputs are chosen, or skipped
    webviewPanel.onDidDispose(() => executeCommand('vscode.open', uri));
    webviewPanel.webview.html = createWebViewContent(this.context, webviewPanel.webview, 'dmn-rule-editor');
  }
}
