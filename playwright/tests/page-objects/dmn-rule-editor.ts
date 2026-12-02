import { expect, type Locator } from '@playwright/test';
import { webViewFrameLocator } from './webview-util';
import type { WorkspacePage } from './workspace-page';

export class DmnRuleEditor {
  readonly tab: Locator;
  readonly view: Locator;
  readonly title: Locator;
  readonly input: Locator;
  readonly output: Locator;
  readonly createButton: Locator;
  readonly skipButton: Locator;

  constructor(
    readonly wsPage: WorkspacePage,
    readonly ruleName: string
  ) {
    this.tab = wsPage.page.locator(`div.tab:has-text("DMN Rule ${ruleName}")`);
    this.view = webViewFrameLocator(wsPage);
    this.title = this.view.getByRole('heading', { name: `Inputs and outputs of ${ruleName}` });
    this.input = this.view.getByRole('combobox').nth(0);
    this.output = this.view.getByRole('combobox').nth(1);
    this.createButton = this.view.getByRole('button', { name: 'Create decision table' });
    this.skipButton = this.view.getByRole('button', { name: 'Skip, keep the default table' });
  }

  async expectVisible() {
    await expect(this.tab).toBeVisible();
    await expect(this.title).toBeVisible();
  }

  async chooseDataClass(picker: Locator, dataClass: string) {
    await picker.fill(dataClass);
    await this.view
      .getByRole('option')
      .filter({ has: this.view.getByText(dataClass, { exact: true }) })
      .click();
  }
}
