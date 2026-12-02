import type { NotificationType, RequestType } from 'vscode-messenger-common';

// keep in sync with extension/src/editors/dmn-rule-editor/webview-communication.ts
export type ChosenField = { name: string; type: string };
export type ChosenObject = { dataClass: string; fullQualifiedName: string; fields: ChosenField[] };
export type DmnRule = { model: string; supportedTypes: string[] };
export type DmnRuleEditorSelection = { input: ChosenObject; output: ChosenObject };
export type DmnRuleEditorApplyResult = { error?: string };

export const DmnRuleEditorRuleRequest: RequestType<void, DmnRule> = { method: 'dmnRuleEditor/rule' };
export const DmnRuleEditorApplyRequest: RequestType<DmnRuleEditorSelection, DmnRuleEditorApplyResult> = { method: 'dmnRuleEditor/apply' };
export const DmnRuleEditorSkipNotification: NotificationType<void> = { method: 'dmnRuleEditor/skip' };

export type RuleField = {
  name: string;
  /** as the engine names it, e.g. BigDecimal or List<com.acme.Line> */
  type: string;
  /** without packages, e.g. List<Line> */
  simpleType: string;
  supported: boolean;
};

export type RuleDataClass = {
  fullQualifiedName: string;
  name: string;
  namespace: string;
  fields: RuleField[];
};
