import { test, expect } from '../fixtures/test-fixtures';
import { LandingPage } from '../pages/LandingPage';

test.describe('Landing Page & Navigation', () => {
  let landingPage: LandingPage;

  test.beforeEach(async ({ page }) => {
    landingPage = new LandingPage(page);
    await landingPage.goto();
  });

  test('should display the main hero title and branding', async ({ page }) => {
    await expect(page).toHaveTitle(/FinTrack/i);
    await expect(landingPage.heroTitle).toContainText('money goes');
    await expect(page.locator('text=Personal Finance Made Simple')).toBeVisible();
  });

  test('should navigate to Register page when clicking "Start for free"', async ({ page }) => {
    await landingPage.clickGetStarted();
    await expect(page).toHaveURL(/.*register/);
    await expect(page.locator('h1')).toContainText('Create your account');
  });

  test('should navigate to Login page when clicking "Sign In"', async ({ page }) => {
    await landingPage.clickSignIn();
    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('h1')).toContainText('Welcome back');
  });

  test('should toggle dark/light theme correctly', async () => {
    const { initialClass, updatedClass } = await landingPage.toggleTheme();
    expect(initialClass).not.toEqual(updatedClass);
  });

  test('should render feature highlights and pricing plans', async ({ page }) => {
    await expect(page.locator('text=Income Tracking')).toBeVisible();
    await expect(page.locator('text=Expense Management')).toBeVisible();
    await expect(page.locator('text=Visual Insights')).toBeVisible();
    await expect(page.locator('text=Monthly Trends')).toBeVisible();
    await expect(page.locator('text=Free')).toBeVisible();
    await expect(page.locator('text=Pro')).toBeVisible();
  });
});
