import type { NotificationType, RequestType } from 'vscode-messenger-common';
import type { RuleField } from './dataclass-fields';

// keep in sync with webviews/dmn-rule-editor/src/protocol.ts
export type DmnRuleEditorInit = { model: string; fields: RuleField[] };
export type DmnRuleEditorSelection = { inputs: string[]; outputs: string[] };
export type DmnRuleEditorApplyResult = { error?: string };

export const DmnRuleEditorInitRequest: RequestType<void, DmnRuleEditorInit> = { method: 'dmnRuleEditor/init' };
export const DmnRuleEditorApplyRequest: RequestType<DmnRuleEditorSelection, DmnRuleEditorApplyResult> = { method: 'dmnRuleEditor/apply' };
export const DmnRuleEditorSkipNotification: NotificationType<void> = { method: 'dmnRuleEditor/skip' };
