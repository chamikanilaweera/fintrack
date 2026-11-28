import { test, expect } from '../fixtures/test-fixtures';
import { DashboardPage } from '../pages/DashboardPage';

test.describe('Mobile Responsiveness & Viewports', () => {
  test.use({ viewport: { width: 375, height: 667 } }); // Mobile iPhone SE size

  test('should display mobile drawer navigation and toggle sidebar menu', async ({ authenticatedPage }) => {
    const dashboardPage = new DashboardPage(authenticatedPage);
    await dashboardPage.goto();

    // Mobile menu hamburger button should be visible on small screens
    await expect(dashboardPage.mobileMenuButton).toBeVisible();

    // Open mobile sidebar drawer
    await dashboardPage.mobileMenuButton.click();

    // Verify navigation links inside drawer
    const incomeLink = authenticatedPage.locator('a:has-text("Income")').first();
    await expect(incomeLink).toBeVisible();

    // Navigate to Income
    await incomeLink.click();
    await expect(authenticatedPage).toHaveURL(/.*income/);
  });
});
