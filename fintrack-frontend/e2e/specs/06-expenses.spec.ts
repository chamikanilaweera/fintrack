import { test, expect } from '../fixtures/test-fixtures';
import { ExpensesPage } from '../pages/ExpensesPage';

test.describe('Expenses Management Module', () => {
  let expensesPage: ExpensesPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    expensesPage = new ExpensesPage(authenticatedPage);
    await expensesPage.goto();
  });

  test('should display existing expense records with categories', async () => {
    await expensesPage.expectExpenseInList('Supermarket Groceries');
    await expensesPage.expectExpenseInList('Electricity & Internet');
  });

  test('should open Add Expense modal and select category', async () => {
    await expensesPage.openAddDialog();
    await expect(expensesPage.titleInput).toBeVisible();
    await expect(expensesPage.amountInput).toBeVisible();
    await expensesPage.selectCategory('Shopping');
    await expensesPage.cancelDialogButton.click();
  });

  test('should successfully record a new expense', async () => {
    await expensesPage.addExpense('Dinner with Friends', '65', 'Food', '2026-11-22', 'Weekend dinner');
    await expensesPage.expectExpenseInList('Dinner with Friends');
  });

  test('should filter expenses using search input', async ({ authenticatedPage }) => {
    await expensesPage.searchExpense('Groceries');
    await expect(authenticatedPage.locator('div:has-text("Supermarket Groceries")').first()).toBeVisible();
    await expect(authenticatedPage.locator('div:has-text("Electricity & Internet")').first()).not.toBeVisible();
  });

  test('should delete an expense entry', async ({ authenticatedPage }) => {
    await expensesPage.deleteExpense('Electricity & Internet');
    await expensesPage.waitForToast('deleted');
    await expect(authenticatedPage.locator('div:has-text("Electricity & Internet")').first()).not.toBeVisible({ timeout: 5000 });
  });
});
