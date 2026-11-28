import { test, expect } from '../fixtures/test-fixtures';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Dashboard & Navigation Modules', () => {
  let dashboardPage: DashboardPage;

  test.beforeEach(async ({ authenticatedPage }) => {
    dashboardPage = new DashboardPage(authenticatedPage);
    await dashboardPage.goto();
  });

  test('should display dashboard overview and balance metrics', async () => {
    await dashboardPage.expectDashboardLoaded();
    await expect(dashboardPage.totalBalanceCard).toBeVisible();
    await expect(dashboardPage.totalIncomeCard).toBeVisible();
    await expect(dashboardPage.totalExpensesCard).toBeVisible();
  });

  test('should display Financial Health score card with recommendations', async ({ authenticatedPage }) => {
    await expect(dashboardPage.healthScoreCard).toBeVisible();
    await expect(authenticatedPage.locator('text=Savings Rate')).toBeVisible();
    await expect(authenticatedPage.locator('text=Budget Perf.')).toBeVisible();
  });

  test('should navigate to Income module via sidebar', async ({ authenticatedPage }) => {
    await dashboardPage.navigateViaSidebar('Income');
    await expect(authenticatedPage).toHaveURL(/.*income/);
  });

  test('should navigate to Expenses module via sidebar', async ({ authenticatedPage }) => {
    await dashboardPage.navigateViaSidebar('Expenses');
    await expect(authenticatedPage).toHaveURL(/.*expenses/);
  });

  test('should navigate to Budgets module via sidebar', async ({ authenticatedPage }) => {
    await dashboardPage.navigateViaSidebar('Budgets');
    await expect(authenticatedPage).toHaveURL(/.*budgets/);
  });

  test('should navigate to Savings Goals module via sidebar', async ({ authenticatedPage }) => {
    await dashboardPage.navigateViaSidebar('Savings Goals');
    await expect(authenticatedPage).toHaveURL(/.*savings/);
  });
});
