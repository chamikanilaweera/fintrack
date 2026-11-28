import { test, expect } from '../fixtures/test-fixtures';
import { IncomePage } from '../pages/IncomePage';

test.describe('Income Management Module', () => {
  let incomePage: IncomePage;

  test.beforeEach(async ({ authenticatedPage }) => {
    incomePage = new IncomePage(authenticatedPage);
    await incomePage.goto();
  });

  test('should display existing income records', async () => {
    await incomePage.expectIncomeInList('Tech Salary');
    await incomePage.expectIncomeInList('Freelance Design');
  });

  test('should open Add Income dialog and display form inputs', async () => {
    await incomePage.openAddDialog();
    await expect(incomePage.sourceInput).toBeVisible();
    await expect(incomePage.amountInput).toBeVisible();
    await expect(incomePage.dateInput).toBeVisible();
    await incomePage.cancelDialogButton.click();
    await expect(incomePage.dialog).not.toBeVisible();
  });

  test('should validate required fields when submitting empty income form', async ({ authenticatedPage }) => {
    await incomePage.openAddDialog();
    await incomePage.submitForm();
    await expect(authenticatedPage.locator('text=Income source is required.')).toBeVisible();
  });

  test('should successfully record a new income transaction', async () => {
    await incomePage.addIncome('Consulting Gig', '850', '2026-11-20', 'Special project');
    await incomePage.expectIncomeInList('Consulting Gig');
  });

  test('should delete an income entry with confirmation', async ({ authenticatedPage }) => {
    await incomePage.deleteIncome('Freelance Design');
    await incomePage.waitForToast('deleted');
    await expect(authenticatedPage.locator('div:has-text("Freelance Design")').first()).not.toBeVisible({ timeout: 5000 });
  });
});
