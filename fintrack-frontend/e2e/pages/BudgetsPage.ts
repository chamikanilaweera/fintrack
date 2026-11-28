import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class BudgetsPage extends BasePage {
  readonly addBudgetButton: Locator;
  readonly dialog: Locator;
  readonly categoryTrigger: Locator;
  readonly limitInput: Locator;
  readonly submitDialogButton: Locator;

  constructor(page: Page) {
    super(page);
    this.addBudgetButton = page.locator('button:has-text("Add Budget"), button:has-text("Create Budget")').first();
    this.dialog = page.locator('[role="dialog"]');
    this.categoryTrigger = page.locator('[role="dialog"] [role="combobox"]').first();
    this.limitInput = page.locator('input[placeholder="0.00"]').first();
    this.submitDialogButton = page.locator('[role="dialog"] button:has-text("Add Budget"), [role="dialog"] button:has-text("Save")').first();
  }

  async goto() {
    await this.page.goto('/budgets');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async addBudget(categoryName: string, limit: string) {
    await this.addBudgetButton.click();
    await expect(this.dialog).toBeVisible();
    await this.categoryTrigger.click();
    await this.page.locator(`[role="option"]:has-text("${categoryName}")`).click();
    await this.limitInput.fill(limit);
    await this.submitDialogButton.click();
    await expect(this.dialog).not.toBeVisible({ timeout: 5000 });
  }

  async expectBudgetForCategory(categoryName: string) {
    const card = this.page.locator(`div:has-text("${categoryName}")`).first();
    await expect(card).toBeVisible({ timeout: 6000 });
  }
}
