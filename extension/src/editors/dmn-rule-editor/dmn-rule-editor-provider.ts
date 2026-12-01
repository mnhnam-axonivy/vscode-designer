import type { ExtensionContext, Uri } from 'vscode';
import { l10n, ViewColumn, window } from 'vscode';
import { messenger } from '../..';
import { executeCommand, registerCommand } from '../../base/commands';
import { createWebViewContent } from '../webview-helper';
import { setupCommunication } from './webview-communication';

/**
 * The page of New DMN Rule that chooses the inputs and outputs of the decision table. It edits no .dmn file, the DMN editor
 * does: like the custom field editor, it registers only the command that opens it.
 */
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class DmnRuleEditorProvider {
  static readonly viewType = 'ivy.dmnRuleEditor';

  private constructor() {}

  static register(context: ExtensionContext, websocketUrl: URL) {
    registerCommand('ivyEditor.openDmnRuleEditor', context, (uri: Uri, model: string, projectDirectory: string) => {
      const webviewPanel = window.createWebviewPanel(DmnRuleEditorProvider.viewType, l10n.t('DMN Rule {0}', model), ViewColumn.Active, {
        enableScripts: true,
        retainContextWhenHidden: true
      });
      setupCommunication(websocketUrl, messenger, webviewPanel, uri, model, projectDirectory);
      // the rule file opens once its inputs and outputs are chosen, or skipped
      webviewPanel.onDidDispose(() => executeCommand('vscode.open', uri));
      webviewPanel.webview.html = createWebViewContent(context, webviewPanel.webview, 'dmn-rule-editor');
    });
  }
}
