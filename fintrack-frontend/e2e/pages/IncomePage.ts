import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class IncomePage extends BasePage {
  readonly addIncomeButton: Locator;
  readonly searchInput: Locator;
  readonly dialog: Locator;
  readonly sourceInput: Locator;
  readonly amountInput: Locator;
  readonly dateInput: Locator;
  readonly recurringSelect: Locator;
  readonly descriptionInput: Locator;
  readonly submitDialogButton: Locator;
  readonly cancelDialogButton: Locator;

  constructor(page: Page) {
    super(page);
    this.addIncomeButton = page.locator('button:has-text("Add Income"), button:has-text("Add Your First Income")').first();
    this.searchInput = page.locator('input[placeholder*="Search"]');
    this.dialog = page.locator('[role="dialog"]');
    this.sourceInput = page.locator('input[placeholder="e.g. Salary, Freelance"]');
    this.amountInput = page.locator('input[placeholder="0.00"]').first();
    this.dateInput = page.locator('input[type="date"]');
    this.recurringSelect = page.locator('[role="combobox"]').first();
    this.descriptionInput = page.locator('textarea[placeholder="Add a note..."]');
    this.submitDialogButton = page.locator('[role="dialog"] button:has-text("Add Income"), [role="dialog"] button:has-text("Update Income")');
    this.cancelDialogButton = page.locator('[role="dialog"] button:has-text("Cancel")');
  }

  async goto() {
    await this.page.goto('/income');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openAddDialog() {
    await this.addIncomeButton.click();
    await expect(this.dialog).toBeVisible();
  }

  async fillIncomeForm(source: string, amount: string, date?: string, description?: string) {
    await this.sourceInput.fill(source);
    await this.amountInput.fill(amount);
    if (date) {
      await this.dateInput.fill(date);
    }
    if (description) {
      await this.descriptionInput.fill(description);
    }
  }

  async submitForm() {
    await this.submitDialogButton.click();
  }

  async addIncome(source: string, amount: string, date?: string, description?: string) {
    await this.openAddDialog();
    await this.fillIncomeForm(source, amount, date, description);
    await this.submitForm();
    await expect(this.dialog).not.toBeVisible({ timeout: 5000 });
  }

  async expectIncomeInList(source: string) {
    const item = this.page.locator(`div:has-text("${source}")`).first();
    await expect(item).toBeVisible({ timeout: 6000 });
  }

  async deleteIncome(source: string) {
    const row = this.page.locator(`div:has-text("${source}")`).locator('xpath=ancestor::div[contains(@class, "group") or contains(@class, "flex items-center")]').first();
    await row.hover();
    const deleteBtn = row.locator('button:has(svg.lucide-trash-2)');

    // Accept confirm dialog
    this.page.once('dialog', async dialog => {
      await dialog.accept();
    });

    await deleteBtn.click();
  }
}
