import { test as base, Page } from '@playwright/test';
import {
  mockUser,
  mockToken,
  mockCategories,
  mockIncomes,
  mockExpenses,
  mockBudgets,
  mockSavingsGoals,
  mockAnalyticsSummary,
  mockHealthScore,
  mockInsights,
} from './mockData';

export async function setupApiMocks(page: Page) {
  // If user explicitly tests against real backend, skip mocking
  if (process.env.USE_REAL_BACKEND === 'true') {
    return;
  }

  // Mutable mock stores for CRUD assertions during test run
  let currentIncomes = [...mockIncomes];
  let currentExpenses = [...mockExpenses];
  let currentBudgets = [...mockBudgets];
  let currentSavings = [...mockSavingsGoals];

  // Intercept all /api/ calls
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();

    // CORS preflight
    if (method === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    // 1. Auth routes
    if (path.endsWith('/auth/login') && method === 'POST') {
      const body = route.request().postDataJSON();
      if (body.email === 'invalid@example.com' || body.password === 'wrongpassword') {
        return route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Invalid email or password' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: mockToken, user: { ...mockUser, email: body.email } }),
      });
    }

    if (path.endsWith('/auth/register') && method === 'POST') {
      const body = route.request().postDataJSON();
      if (body.email === 'existing@example.com') {
        return route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Email already registered' }),
        });
      }
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          token: mockToken,
          user: { ...mockUser, name: body.name, email: body.email },
          message: 'Registration successful',
        }),
      });
    }

    if (path.endsWith('/auth/resend-verification') && method === 'POST') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Verification link resent successfully' }),
      });
    }

    // 2. Profile & Analytics
    if (path.endsWith('/profile') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockUser),
      });
    }

    if (path.endsWith('/profile/widgets')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ preferences: { hidden: [] } }),
      });
    }

    if (path.endsWith('/analytics/summary') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockAnalyticsSummary),
      });
    }

    if (path.endsWith('/analytics/health') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockHealthScore),
      });
    }

    if (path.endsWith('/analytics/insights') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockInsights),
      });
    }

    // 3. Income routes
    if (path.endsWith('/income') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(currentIncomes),
      });
    }

    if (path.endsWith('/income') && method === 'POST') {
      const data = route.request().postDataJSON();
      const newIncome = {
        id: `inc_${Date.now()}`,
        userId: mockUser.id,
        source: data.source,
        amount: Number(data.amount),
        date: data.date,
        description: data.description || '',
        recurring: data.recurring || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      currentIncomes.unshift(newIncome);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newIncome),
      });
    }

    if (path.includes('/income/') && method === 'DELETE') {
      const id = path.split('/').pop();
      currentIncomes = currentIncomes.filter(i => i.id !== id);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Income deleted successfully' }),
      });
    }

    // 4. Expense routes
    if (path.endsWith('/expenses/categories') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockCategories),
      });
    }

    if (path.endsWith('/expenses') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(currentExpenses),
      });
    }

    if (path.endsWith('/expenses') && method === 'POST') {
      const data = route.request().postDataJSON();
      const cat = mockCategories.find(c => c.id === data.categoryId) || { id: data.categoryId, name: 'Other' };
      const newExpense = {
        id: `exp_${Date.now()}`,
        userId: mockUser.id,
        categoryId: data.categoryId,
        title: data.title,
        amount: Number(data.amount),
        date: data.date,
        description: data.description || '',
        recurring: data.recurring || null,
        category: cat,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      currentExpenses.unshift(newExpense);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newExpense),
      });
    }

    if (path.includes('/expenses/') && method === 'DELETE') {
      const id = path.split('/').pop();
      currentExpenses = currentExpenses.filter(e => e.id !== id);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Expense deleted successfully' }),
      });
    }

    // 5. Budgets
    if (path.endsWith('/budgets') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(currentBudgets),
      });
    }

    if (path.endsWith('/budgets') && method === 'POST') {
      const data = route.request().postDataJSON();
      const cat = mockCategories.find(c => c.id === data.categoryId) || { id: data.categoryId, name: 'Other' };
      const newBudget = {
        id: `bud_${Date.now()}`,
        userId: mockUser.id,
        categoryId: data.categoryId,
        monthlyLimit: Number(data.monthlyLimit),
        used: 0,
        remaining: Number(data.monthlyLimit),
        percentage: 0,
        category: cat,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      currentBudgets.unshift(newBudget);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newBudget),
      });
    }

    // 6. Savings Goals
    if (path.endsWith('/savings') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(currentSavings),
      });
    }

    if (path.endsWith('/savings') && method === 'POST') {
      const data = route.request().postDataJSON();
      const newGoal = {
        id: `sav_${Date.now()}`,
        userId: mockUser.id,
        name: data.name,
        targetAmount: Number(data.targetAmount),
        currentAmount: Number(data.currentAmount || 0),
        deadline: data.deadline || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      currentSavings.unshift(newGoal);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newGoal),
      });
    }

    // Default fallback
    return route.continue();
  });
}

/**
 * Custom fixture setup
 */
type CustomFixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<CustomFixtures>({
  // Automatically apply mock routing to every test
  page: async ({ page }, use) => {
    await setupApiMocks(page);
    await use(page);
  },

  // Authenticated page fixture: injects token & user into localStorage
  authenticatedPage: async ({ page }, use) => {
    await setupApiMocks(page);

    // Navigate to a blank or origin page first to set localStorage
    await page.goto('/login');
    await page.evaluate(({ token, user }) => {
      localStorage.setItem('fintrack_token', token);
      localStorage.setItem('fintrack_user', JSON.stringify(user));
    }, { token: mockToken, user: mockUser });

    await use(page);
  },
});

export { expect } from '@playwright/test';
