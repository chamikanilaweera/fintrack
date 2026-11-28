import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LandingPage extends BasePage {
  readonly heroTitle: Locator;
  readonly getStartedButton: Locator;
  readonly signInButton: Locator;
  readonly featuresSection: Locator;
  readonly pricingSection: Locator;

  constructor(page: Page) {
    super(page);
    this.heroTitle = page.locator('h1');
    this.getStartedButton = page.locator('a[href="/register"]:has-text("Start for free"), a[href="/register"]:has-text("Get Started")').first();
    this.signInButton = page.locator('a[href="/login"]:has-text("Sign In")').first();
    this.featuresSection = page.locator('text=Income Tracking');
    this.pricingSection = page.locator('text=Perfect for personal use');
  }

  async goto() {
    await this.page.goto('/');
    await this.page.waitForLoadState('domcontentloaded');
  }

  async clickGetStarted() {
    await this.getStartedButton.click();
    await this.page.waitForURL('**/register');
  }

  async clickSignIn() {
    await this.signInButton.click();
    await this.page.waitForURL('**/login');
  }
}
