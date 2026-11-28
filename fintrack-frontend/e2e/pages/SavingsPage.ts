import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class SavingsPage extends BasePage {
  readonly addGoalButton: Locator;
  readonly dialog: Locator;
  readonly nameInput: Locator;
  readonly targetAmountInput: Locator;
  readonly deadlineInput: Locator;
  readonly submitDialogButton: Locator;

  constructor(page: Page) {
    super(page);
    this.addGoalButton = page.locator('button:has-text("Add Goal"), button:has-text("New Goal")').first();
    this.dialog = page.locator('[role="dialog"]');
    this.nameInput = page.locator('input[placeholder*="Emergency"], input[name="name"], input[placeholder*="Vacation"]').first();
    this.targetAmountInput = page.locator('input[placeholder="0.00"]').first();
    this.deadlineInput = page.locator('input[type="date"]');
    this.submitDialogButton = page.locator('[role="dialog"] button:has-text("Add Goal"), [role="dialog"] button:has-text("Create")').first();
  }

  async goto() {
    await this.page.goto('/savings');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async addSavingsGoal(name: string, targetAmount: string, deadline?: string) {
    await this.addGoalButton.click();
    await expect(this.dialog).toBeVisible();
    // Fill first text input if nameInput placeholder varies
    const nameField = this.dialog.locator('input[type="text"]').first();
    await nameField.fill(name);
    await this.targetAmountInput.fill(targetAmount);
    if (deadline && await this.deadlineInput.isVisible()) {
      await this.deadlineInput.fill(deadline);
    }
    await this.submitDialogButton.click();
    await expect(this.dialog).not.toBeVisible({ timeout: 5000 });
  }

  async expectGoalInList(name: string) {
    const goalCard = this.page.locator(`div:has-text("${name}")`).first();
    await expect(goalCard).toBeVisible({ timeout: 6000 });
  }
}
