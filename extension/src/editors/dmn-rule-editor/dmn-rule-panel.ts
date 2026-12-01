import path from 'path';
import type { ExtensionContext, Uri } from 'vscode';
import { l10n, ViewColumn, window, workspace } from 'vscode';
import { Messenger } from 'vscode-messenger';
import type { NotificationType, RequestType } from 'vscode-messenger-common';
import { executeCommand } from '../../base/commands';
import { extensionLogOutputChannel } from '../../base/extension-output-channel';
import { IvyEngineManager } from '../../engine/engine-manager';
import { getTransitiveDependencyIds } from '../../project-explorer/ivy-project-tree-data-provider';
import { createWebViewContent } from '../webview-helper';
import { type DataClass, dmnTypeOf, fieldId, readDataClasses, type RuleField, ruleFields } from './dataclass-fields';
import { type DmnField, generateDmn } from './dmn-generator';

// keep in sync with webviews/dmn-rule-editor/src/protocol.ts
type Selection = { inputs: string[]; outputs: string[] };
const initType: RequestType<void, { model: string; fields: RuleField[] }> = { method: 'dmnRuleEditor/init' };
const applyType: RequestType<Selection, { error?: string }> = { method: 'dmnRuleEditor/apply' };
const skipType: NotificationType<void> = { method: 'dmnRuleEditor/skip' };

/** The project, followed by the projects it requires that are not packed: a packed project has no data class files. */
const projectDirectories = async (projectDirectory: string) => {
  const projects = (await IvyEngineManager.instance.projects(true)) ?? [];
  const project = projects.find(
    candidate => !candidate.id.isIar && path.resolve(candidate.projectDirectory) === path.resolve(projectDirectory)
  );
  if (!project) {
    return [projectDirectory];
  }
  const dependencyIds = getTransitiveDependencyIds(project, new Map(projects.map(candidate => [candidate.id.id, candidate])));
  const required = projects.filter(candidate => !candidate.id.isIar && dependencyIds.has(candidate.id.id));
  return [projectDirectory, ...required.map(candidate => candidate.projectDirectory)];
};

const chosenFields = (ids: string[], dataClasses: DataClass[]): DmnField[] =>
  ids.flatMap(id => {
    for (const dataClass of dataClasses) {
      const field = dataClass.fields.find(candidate => fieldId(dataClass, candidate) === id);
      const type = field ? dmnTypeOf(field.type) : undefined;
      if (field && type) {
        return [{ dataClass: dataClass.simpleName, name: field.name, type }];
      }
    }
    return [];
  });

const labels = (fields: DmnField[]) => fields.map(field => `${field.dataClass}.${field.name}`).join(', ');

const createDecisionTable = async (model: string, uri: Uri, dataClasses: DataClass[], selection: Selection) => {
  const inputs = chosenFields(selection.inputs, dataClasses);
  const outputs = chosenFields(selection.outputs, dataClasses);
  if (inputs.length === 0 || outputs.length === 0) {
    return { error: l10n.t('No items selected. Please select at least one item.') };
  }
  const description = `Created with New DMN Rule. Inputs: ${labels(inputs)}. Outputs: ${labels(outputs)}.`;
  await workspace.fs.writeFile(uri, new TextEncoder().encode(generateDmn({ model, inputs, outputs, description })));
  return {};
};

export const openDmnRulePanel = (context: ExtensionContext, model: string, uri: Uri, projectDirectory: string) => {
  const panel = window.createWebviewPanel('ivy.dmnRuleEditor', l10n.t('DMN Rule {0}', model), ViewColumn.Active, {
    enableScripts: true,
    retainContextWhenHidden: true
  });
  const dataClasses = projectDirectories(projectDirectory).then(directories =>
    readDataClasses(directories, message => extensionLogOutputChannel.warn(message))
  );
  const messenger = new Messenger();
  messenger.registerWebviewPanel(panel);
  messenger.onRequest(initType, async () => ({ model, fields: ruleFields(await dataClasses) }));
  messenger.onRequest(applyType, async selection => {
    const result = await createDecisionTable(model, uri, await dataClasses, selection);
    if (!result.error) {
      // after the answer is sent
      setTimeout(() => panel.dispose());
    }
    return result;
  });
  messenger.onNotification(skipType, () => panel.dispose());
  panel.onDidDispose(() => executeCommand('vscode.open', uri));
  panel.webview.html = createWebViewContent(context, panel.webview, 'dmn-rule-editor');
};
