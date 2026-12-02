import type { NotificationType, RequestType } from 'vscode-messenger-common';

// keep in sync with extension/src/editors/dmn-rule-editor/webview-communication.ts
/** A field with its type as the engine names it, e.g. BigDecimal, com.acme.Customer or List<com.acme.Line>. */
export type JavaField = { name: string; type: string };
export type DmnRule = { model: string; supportedTypes: string[] };
/** The input and the output data class by their full qualified names, and the fields of the types the page knows. */
export type DmnRuleEditorSelection = { input: string; output: string; types: Record<string, JavaField[]> };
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
  /** a value, a list or a data class that can be a column of a decision table */
  supported: boolean;
};

export type RuleDataClass = {
  fullQualifiedName: string;
  name: string;
  namespace: string;
  fields: RuleField[];
};
