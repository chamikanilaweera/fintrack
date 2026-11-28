import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly signUpLink: Locator;
  readonly forgotPasswordLink: Locator;
  readonly demoModeBadge: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    this.submitButton = page.locator('button[type="submit"]:has-text("Sign In")');
    this.signUpLink = page.locator('a[href="/register"]:has-text("Sign up")');
    this.forgotPasswordLink = page.locator('a[href="/forgot-password"]');
    this.demoModeBadge = page.locator('text=Demo Mode');
  }

  async goto() {
    await this.page.goto('/login');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async login(email: string, pass: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(pass);
    await this.submitButton.click();
  }

  async expectLoginSuccess() {
    await this.page.waitForURL('**/dashboard', { timeout: 8000 });
  }

  async expectLoginError(errorMessage?: string) {
    const errorToast = this.page.locator('[role="status"], [role="alert"], div:has-text("failed"), div:has-text("Invalid")').first();
    await expect(errorToast).toBeVisible({ timeout: 5000 });
    if (errorMessage) {
      await expect(errorToast).toContainText(errorMessage);
    }
  }
}
