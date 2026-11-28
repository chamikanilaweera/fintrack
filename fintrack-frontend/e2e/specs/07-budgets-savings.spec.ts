import { test, expect } from '../fixtures/test-fixtures';
import { BudgetsPage } from '../pages/BudgetsPage';
import { SavingsPage } from '../pages/SavingsPage';

test.describe('Budgets and Savings Goals', () => {
  test('should display budgets and add a new category limit', async ({ authenticatedPage }) => {
    const budgetsPage = new BudgetsPage(authenticatedPage);
    await budgetsPage.goto();

    await budgetsPage.expectBudgetForCategory('Food');
    await budgetsPage.expectBudgetForCategory('Bills');

    // Add budget for Transport
    await budgetsPage.addBudget('Transport', '300');
    await budgetsPage.expectBudgetForCategory('Transport');
  });

  test('should display savings goals and add a new savings goal', async ({ authenticatedPage }) => {
    const savingsPage = new SavingsPage(authenticatedPage);
    await savingsPage.goto();

    await savingsPage.expectGoalInList('Emergency Fund');
    await savingsPage.expectGoalInList('New Laptop');

    // Add new goal
    await savingsPage.addSavingsGoal('Dream Vacation', '5000', '2027-12-31');
    await savingsPage.expectGoalInList('Dream Vacation');
  });
});
