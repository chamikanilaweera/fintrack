export interface MockUser {
  id: string;
  name: string;
  email: string;
  currency: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

export const mockUser: MockUser = {
  id: 'usr_mock_123',
  name: 'Test User',
  email: 'testuser@example.com',
  currency: 'USD',
  emailVerified: true,
  avatarUrl: null,
  createdAt: new Date().toISOString(),
};

export const mockToken = 'mock_jwt_token_for_playwright_e2e_testing';

export const mockCategories = [
  { id: 'cat_food', name: 'Food' },
  { id: 'cat_transport', name: 'Transport' },
  { id: 'cat_shopping', name: 'Shopping' },
  { id: 'cat_bills', name: 'Bills' },
  { id: 'cat_health', name: 'Health' },
  { id: 'cat_education', name: 'Education' },
  { id: 'cat_travel', name: 'Travel' },
  { id: 'cat_other', name: 'Other' },
];

export const mockIncomes = [
  {
    id: 'inc_1',
    userId: 'usr_mock_123',
    source: 'Tech Salary',
    amount: 5000,
    date: '2026-11-01',
    description: 'Monthly base salary',
    recurring: 'monthly',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'inc_2',
    userId: 'usr_mock_123',
    source: 'Freelance Design',
    amount: 1200,
    date: '2026-11-15',
    description: 'UI/UX project payout',
    recurring: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const mockExpenses = [
  {
    id: 'exp_1',
    userId: 'usr_mock_123',
    categoryId: 'cat_food',
    title: 'Supermarket Groceries',
    amount: 350,
    date: '2026-11-05',
    description: 'Weekly grocery supplies',
    recurring: 'weekly',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    category: { id: 'cat_food', name: 'Food' },
  },
  {
    id: 'exp_2',
    userId: 'usr_mock_123',
    categoryId: 'cat_bills',
    title: 'Electricity & Internet',
    amount: 150,
    date: '2026-11-10',
    description: 'Utility bills',
    recurring: 'monthly',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    category: { id: 'cat_bills', name: 'Bills' },
  },
];

export const mockBudgets = [
  {
    id: 'bud_1',
    userId: 'usr_mock_123',
    categoryId: 'cat_food',
    monthlyLimit: 600,
    used: 350,
    remaining: 250,
    percentage: 58.3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    category: { id: 'cat_food', name: 'Food' },
  },
  {
    id: 'bud_2',
    userId: 'usr_mock_123',
    categoryId: 'cat_bills',
    monthlyLimit: 200,
    used: 150,
    remaining: 50,
    percentage: 75.0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    category: { id: 'cat_bills', name: 'Bills' },
  },
];

export const mockSavingsGoals = [
  {
    id: 'sav_1',
    userId: 'usr_mock_123',
    name: 'Emergency Fund',
    targetAmount: 10000,
    currentAmount: 4500,
    deadline: '2027-12-31',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sav_2',
    userId: 'usr_mock_123',
    name: 'New Laptop',
    targetAmount: 2000,
    currentAmount: 1500,
    deadline: '2027-06-30',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const mockAnalyticsSummary = {
  summary: [
    { label: 'Oct', income: 4800, expenses: 1900, savings: 2900 },
    { label: 'Nov', income: 6200, expenses: 500, savings: 5700 },
  ],
  categoryBreakdown: [
    { name: 'Food', total: 350 },
    { name: 'Bills', total: 150 },
  ],
};

export const mockHealthScore = {
  score: 82,
  breakdown: {
    savingsScore: 35,
    budgetScore: 24,
    goalScore: 15,
    habitScore: 8,
  },
  recommendations: [
    'Great job! You saved over 50% of your earnings this month.',
    'Keep your grocery spending within the planned $600 limit.',
  ],
};

export const mockInsights = {
  insights: [
    { type: 'positive', message: 'Income increased by 29% compared to last month.' },
    { type: 'neutral', message: 'You have stayed within budget for all categories.' },
  ],
};
