import { expect, type Locator } from '@playwright/test';
import { webViewFrameLocator } from './webview-util';
import type { WorkspacePage } from './workspace-page';

export class DmnRuleEditor {
  readonly tab: Locator;
  readonly view: Locator;
  readonly title: Locator;
  readonly inputs: Locator;
  readonly outputs: Locator;
  readonly createButton: Locator;
  readonly skipButton: Locator;

  constructor(
    readonly wsPage: WorkspacePage,
    readonly ruleName: string
  ) {
    this.tab = wsPage.page.locator(`div.tab:has-text("DMN Rule ${ruleName}")`);
    this.view = webViewFrameLocator(wsPage);
    this.title = this.view.getByRole('heading', { name: `Inputs and outputs of ${ruleName}` });
    this.inputs = this.view.getByRole('combobox').nth(0);
    this.outputs = this.view.getByRole('combobox').nth(1);
    this.createButton = this.view.getByRole('button', { name: 'Create decision table' });
    this.skipButton = this.view.getByRole('button', { name: 'Skip, keep the default table' });
  }

  async expectVisible() {
    await expect(this.tab).toBeVisible();
    await expect(this.title).toBeVisible();
  }

  async chooseField(list: Locator, field: string) {
    await list.fill(field);
    await this.view.getByRole('option', { name: field }).click();
    await list.press('Escape');
  }
}
