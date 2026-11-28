import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ExpensesPage extends BasePage {
  readonly addExpenseButton: Locator;
  readonly searchInput: Locator;
  readonly dialog: Locator;
  readonly titleInput: Locator;
  readonly amountInput: Locator;
  readonly categoryTrigger: Locator;
  readonly dateInput: Locator;
  readonly descriptionInput: Locator;
  readonly submitDialogButton: Locator;
  readonly cancelDialogButton: Locator;

  constructor(page: Page) {
    super(page);
    this.addExpenseButton = page.locator('button:has-text("Add Expense"), button:has-text("Add Your First Expense")').first();
    this.searchInput = page.locator('input[placeholder*="Search"]');
    this.dialog = page.locator('[role="dialog"]');
    this.titleInput = page.locator('input[placeholder="e.g. Groceries, Rent"]');
    this.amountInput = page.locator('input[placeholder="0.00"]').first();
    this.categoryTrigger = page.locator('[role="dialog"] [role="combobox"]').first();
    this.dateInput = page.locator('input[type="date"]');
    this.descriptionInput = page.locator('textarea[placeholder="Add a note..."]');
    this.submitDialogButton = page.locator('[role="dialog"] button:has-text("Add Expense"), [role="dialog"] button:has-text("Update Expense")');
    this.cancelDialogButton = page.locator('[role="dialog"] button:has-text("Cancel")');
  }

  async goto() {
    await this.page.goto('/expenses');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openAddDialog() {
    await this.addExpenseButton.click();
    await expect(this.dialog).toBeVisible();
  }

  async selectCategory(categoryName: string) {
    await this.categoryTrigger.click();
    await this.page.locator(`[role="option"]:has-text("${categoryName}")`).click();
  }

  async addExpense(title: string, amount: string, categoryName: string, date?: string, description?: string) {
    await this.openAddDialog();
    await this.titleInput.fill(title);
    await this.amountInput.fill(amount);
    await this.selectCategory(categoryName);
    if (date) {
      await this.dateInput.fill(date);
    }
    if (description) {
      await this.descriptionInput.fill(description);
    }
    await this.submitDialogButton.click();
    await expect(this.dialog).not.toBeVisible({ timeout: 5000 });
  }

  async expectExpenseInList(title: string) {
    const item = this.page.locator(`div:has-text("${title}")`).first();
    await expect(item).toBeVisible({ timeout: 6000 });
  }

  async searchExpense(keyword: string) {
    await this.searchInput.fill(keyword);
    await this.page.waitForTimeout(300);
  }

  async deleteExpense(title: string) {
    const row = this.page.locator(`div:has-text("${title}")`).locator('xpath=ancestor::div[contains(@class, "group") or contains(@class, "flex items-center")]').first();
    await row.hover();
    const deleteBtn = row.locator('button:has(svg.lucide-trash-2)');

    this.page.once('dialog', async dialog => {
      await dialog.accept();
    });

    await deleteBtn.click();
  }
}
