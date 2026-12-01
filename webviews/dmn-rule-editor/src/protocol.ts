import type { NotificationType, RequestType } from 'vscode-messenger-common';

// keep in sync with extension/src/project-explorer/dmn-rule-editor/protocol.ts
export type RuleField = {
  id: string;
  name: string;
  dataClass: string;
  namespace: string;
  project: string;
  type: string;
  supported: boolean;
};

export type DmnRuleEditorInit = { model: string; fields: RuleField[] };
export type DmnRuleEditorSelection = { inputs: string[]; outputs: string[] };
export type DmnRuleEditorApplyResult = { error?: string };

export const DmnRuleEditorInitRequest: RequestType<void, DmnRuleEditorInit> = { method: 'dmnRuleEditor/init' };
export const DmnRuleEditorApplyRequest: RequestType<DmnRuleEditorSelection, DmnRuleEditorApplyResult> = { method: 'dmnRuleEditor/apply' };
export const DmnRuleEditorSkipNotification: NotificationType<void> = { method: 'dmnRuleEditor/skip' };
