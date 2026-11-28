import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class RegisterPage extends BasePage {
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly signInLink: Locator;
  readonly checkEmailHeader: Locator;
  readonly continueToDashboardButton: Locator;

  constructor(page: Page) {
    super(page);
    this.nameInput = page.locator('input[placeholder="John Doe"]');
    this.emailInput = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    this.submitButton = page.locator('button[type="submit"]:has-text("Create Account")');
    this.signInLink = page.locator('a[href="/login"]:has-text("Sign in")');
    this.checkEmailHeader = page.locator('h1:has-text("Check your email")');
    this.continueToDashboardButton = page.locator('button:has-text("Continue to Dashboard")');
  }

  async goto() {
    await this.page.goto('/register');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async register(name: string, email: string, pass: string) {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(pass);
    await this.submitButton.click();
  }

  async expectRegistrationSuccess() {
    // Either redirected to /dashboard or showed "Check your email"
    const isVerificationShown = await this.checkEmailHeader.isVisible({ timeout: 5000 }).catch(() => false);
    if (isVerificationShown) {
      await expect(this.checkEmailHeader).toBeVisible();
    } else {
      await this.page.waitForURL('**/dashboard', { timeout: 8000 });
    }
  }

  async expectRegistrationError(errorMessage?: string) {
    const errorToast = this.page.locator('[role="status"], [role="alert"], div:has-text("failed"), div:has-text("registered")').first();
    await expect(errorToast).toBeVisible({ timeout: 5000 });
    if (errorMessage) {
      await expect(errorToast).toContainText(errorMessage);
    }
  }
}
