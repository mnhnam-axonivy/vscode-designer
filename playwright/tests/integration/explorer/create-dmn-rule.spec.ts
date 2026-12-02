import { expect } from '@playwright/test';
import { test } from '~/fixtures/baseTest';
import { DmnRuleEditor } from '~/page-objects/dmn-rule-editor';
import { TextEditor } from '~/page-objects/editor';
import { FileExplorer } from '~/page-objects/explorer-view';

test('Add new DMN Rule', async ({ wsPage }) => {
  const explorer = new FileExplorer(wsPage);
  const ruleName = 'member-discount';
  await explorer.addDmnRule(ruleName);
  const dmnRuleEditor = new DmnRuleEditor(wsPage, ruleName);
  await dmnRuleEditor.expectVisible();
  await dmnRuleEditor.chooseDataClass(dmnRuleEditor.input, 'Address');
  await dmnRuleEditor.chooseDataClass(dmnRuleEditor.output, 'Address');
  await dmnRuleEditor.createButton.click();

  await explorer.hasNodeExact(`${ruleName}.dmn`);
  const dmnEditor = new TextEditor(wsPage, `${ruleName}.dmn`);
  await dmnEditor.expectTabActive();
  await expect(dmnEditor.content).toContainText('<inputData id="_input_1" name="address">');
  await expect(dmnEditor.content).toContainText('<text>address.street</text>');
  await expect(dmnEditor.content).toContainText('<variable id="_decision_variable" name="member_discount" typeRef="tAddress"/>');
});

test('Skip keeps the DMN Rule template', async ({ wsPage }) => {
  const explorer = new FileExplorer(wsPage);
  const ruleName = 'skipped-rule';
  await explorer.addDmnRule(ruleName);
  const dmnRuleEditor = new DmnRuleEditor(wsPage, ruleName);
  await dmnRuleEditor.expectVisible();
  await dmnRuleEditor.skipButton.click();

  const dmnEditor = new TextEditor(wsPage, `${ruleName}.dmn`);
  await dmnEditor.expectTabActive();
  await expect(dmnEditor.content).toContainText('<inputData id="_input_1" name="input">');
  await expect(dmnEditor.content).toContainText('<decision id="_decision" name="output">');
});

test('DMN Rule name is checked', async ({ wsPage }) => {
  const explorer = new FileExplorer(wsPage);
  const ruleName = 'member-discount';
  await explorer.addDmnRule(ruleName);
  await new DmnRuleEditor(wsPage, ruleName).skipButton.click();

  await explorer.addDmnRule(ruleName);
  await expect(wsPage.quickInputMessage).toBeVisible();
  await expect(wsPage.quickInputMessage).toHaveText(`A DMN rule with this name already exists: dmn/${ruleName}.dmn`);

  await wsPage.provideUserInput('member discount');
  await expect(wsPage.quickInputMessage).toHaveText('Only letters, digits, and underscores are allowed -- Separate by single "." or "-" -- No spaces -- Cannot be empty');
});
