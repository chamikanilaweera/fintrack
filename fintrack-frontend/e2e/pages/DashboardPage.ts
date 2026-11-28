import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class DashboardPage extends BasePage {
  readonly greetingText: Locator;
  readonly totalBalanceCard: Locator;
  readonly totalIncomeCard: Locator;
  readonly totalExpensesCard: Locator;
  readonly healthScoreCard: Locator;
  readonly quickAddExpenseButton: Locator;
  readonly quickAddIncomeButton: Locator;

  constructor(page: Page) {
    super(page);
    this.greetingText = page.locator('h1, h2').first();
    this.totalBalanceCard = page.locator('text=Total Balance').locator('..');
    this.totalIncomeCard = page.locator('text=Total Income').locator('..');
    this.totalExpensesCard = page.locator('text=Total Expenses').locator('..');
    this.healthScoreCard = page.locator('text=Financial Health Score').first();
    this.quickAddExpenseButton = page.locator('a[href="/expenses"], button:has-text("Add Expense")').first();
    this.quickAddIncomeButton = page.locator('a[href="/income"], button:has-text("Add Income")').first();
  }

  async goto() {
    await this.page.goto('/dashboard');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectDashboardLoaded() {
    await expect(this.page).toHaveURL(/.*dashboard/);
    await expect(this.totalBalanceCard).toBeVisible({ timeout: 10000 });
  }
}
