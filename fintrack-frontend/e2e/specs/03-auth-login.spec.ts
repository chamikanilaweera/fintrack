import { test, expect } from '../fixtures/test-fixtures';
import { LoginPage } from '../pages/LoginPage';

test.describe('Authentication - Login & Session Flow', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('should display login form and demo mode banner', async () => {
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.demoModeBadge).toBeVisible();
  });

  test('should show error notification for invalid login credentials', async () => {
    await loginPage.login('invalid@example.com', 'wrongpassword');
    await loginPage.expectLoginError('Invalid email or password');
  });

  test('should successfully log in and redirect to dashboard', async ({ page }) => {
    await loginPage.login('testuser@example.com', 'securepass123');
    await loginPage.expectLoginSuccess();

    // Verify localStorage has token stored
    const token = await page.evaluate(() => localStorage.getItem('fintrack_token'));
    expect(token).toBeTruthy();
  });

  test('should log out and clear user session', async ({ page }) => {
    // Log in first
    await loginPage.login('testuser@example.com', 'securepass123');
    await loginPage.expectLoginSuccess();

    // Perform logout
    await loginPage.logout();

    // Verify localStorage token is cleared and redirected
    const token = await page.evaluate(() => localStorage.getItem('fintrack_token'));
    expect(token).toBeNull();
  });
});
