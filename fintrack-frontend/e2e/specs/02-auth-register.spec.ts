import { test, expect } from '../fixtures/test-fixtures';
import { RegisterPage } from '../pages/RegisterPage';

test.describe('Authentication - Registration Flow', () => {
  let registerPage: RegisterPage;

  test.beforeEach(async ({ page }) => {
    registerPage = new RegisterPage(page);
    await registerPage.goto();
  });

  test('should display register form with all required fields', async ({ page }) => {
    await expect(registerPage.nameInput).toBeVisible();
    await expect(registerPage.emailInput).toBeVisible();
    await expect(registerPage.passwordInput).toBeVisible();
    await expect(registerPage.submitButton).toBeVisible();
    await expect(registerPage.signInLink).toBeVisible();
  });

  test('should navigate to login page via "Sign in" link', async ({ page }) => {
    await registerPage.signInLink.click();
    await expect(page).toHaveURL(/.*login/);
  });

  test('should enforce minimum password length attribute', async () => {
    await expect(registerPage.passwordInput).toHaveAttribute('minlength', '6');
  });

  test('should complete successful registration', async ({ page }) => {
    await registerPage.register('Kamal Perera', 'kamal.test@example.com', 'password123');
    await registerPage.expectRegistrationSuccess();
  });

  test('should show error notification when email already exists', async ({ page }) => {
    await registerPage.register('Existing User', 'existing@example.com', 'password123');
    await registerPage.expectRegistrationError('Email already registered');
  });
});
