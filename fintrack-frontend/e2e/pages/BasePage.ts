import { Page, Locator, expect } from '@playwright/test';

export class BasePage {
  readonly page: Page;
  readonly themeToggleButton: Locator;
  readonly sidebar: Locator;
  readonly mobileMenuButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.themeToggleButton = page.locator('button:has(svg.lucide-sun, svg.lucide-moon)').first();
    this.sidebar = page.locator('nav.flex-1');
    this.mobileMenuButton = page.locator('button:has(svg.lucide-menu)');
  }

  async waitForToast(message?: string) {
    const toast = this.page.locator('[role="status"], [role="alert"], div:has-text("added"), div:has-text("updated"), div:has-text("deleted"), div:has-text("failed")').first();
    await toast.waitFor({ state: 'visible', timeout: 5000 });
    if (message) {
      await expect(toast).toContainText(message);
    }
    return toast;
  }

  async toggleTheme() {
    const html = this.page.locator('html');
    const initialClass = await html.getAttribute('class') || '';
    await this.themeToggleButton.click();
    await this.page.waitForTimeout(300);
    const updatedClass = await html.getAttribute('class') || '';
    return { initialClass, updatedClass };
  }

  async navigateViaSidebar(label: 'Dashboard' | 'Income' | 'Expenses' | 'Budgets' | 'Savings Goals' | 'Analytics' | 'Reports' | 'Settings') {
    // Check if mobile menu is present and open it if visible
    if (await this.mobileMenuButton.isVisible()) {
      await this.mobileMenuButton.click();
      await this.page.waitForTimeout(200);
    }
    const navLink = this.page.locator(`a:has-text("${label}")`).first();
    await navLink.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  async logout() {
    const logoutBtn = this.page.locator('button:has-text("Sign Out"), button:has(svg.lucide-log-out)').first();
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
    } else {
      // Clear localStorage directly
      await this.page.evaluate(() => {
        localStorage.removeItem('fintrack_token');
        localStorage.removeItem('fintrack_user');
      });
      await this.page.goto('/');
    }
  }
}
