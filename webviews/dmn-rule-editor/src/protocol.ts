import type { NotificationType, RequestType } from 'vscode-messenger-common';

// keep in sync with extension/src/editors/dmn-rule-editor/webview-communication.ts
export type ChosenField = { dataClass: string; name: string; type: string };
export type DmnRule = { model: string; supportedTypes: string[] };
export type DmnRuleEditorSelection = { inputs: ChosenField[]; outputs: ChosenField[] };
export type DmnRuleEditorApplyResult = { error?: string };

export const DmnRuleEditorRuleRequest: RequestType<void, DmnRule> = { method: 'dmnRuleEditor/rule' };
export const DmnRuleEditorApplyRequest: RequestType<DmnRuleEditorSelection, DmnRuleEditorApplyResult> = { method: 'dmnRuleEditor/apply' };
export const DmnRuleEditorSkipNotification: NotificationType<void> = { method: 'dmnRuleEditor/skip' };

export type RuleField = {
  id: string;
  name: string;
  dataClass: string;
  namespace: string;
  /** as the engine names it, e.g. BigDecimal or List<com.acme.Line> */
  type: string;
  /** without packages, e.g. List<Line> */
  simpleType: string;
  supported: boolean;
};
