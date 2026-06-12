// ============================================================
//  FinTrack — Real API Client
//  Connects to Express backend at NEXT_PUBLIC_API_URL
// ============================================================

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('fintrack_token');
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  auth = true
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({ message: 'Unknown error' }));
  if (!res.ok) throw new ApiError(data.message || 'Request failed', res.status);
  return data as T;
}

const get  = <T>(path: string) => request<T>('GET', path);
const post = <T>(path: string, body?: unknown, auth = true) => request<T>('POST', path, body, auth);
const put  = <T>(path: string, body?: unknown) => request<T>('PUT', path, body);
const del  = <T>(path: string) => request<T>('DELETE', path);

// ════════════════════════════════════════════════════════════
//  PUBLIC API
// ════════════════════════════════════════════════════════════
export const api = {
  auth: {
    register: (body: { name: string; email: string; password: string }) =>
      post<{ token: string; user: User; message: string }>('/auth/register', body, false),

    login: (body: { email: string; password: string }) =>
      post<{ token: string; user: User }>('/auth/login', body, false),

    googleAuth: async (_accessToken: string): Promise<{ token: string; user: User }> => {
      throw new ApiError('Google login is not available yet. Please use email & password.', 400);
    },

    verifyEmail: (_token: string) =>
      post<{ message: string }>('/auth/verify-email', { token: _token }, false),

    resendVerification: (email: string) =>
      post<{ message: string }>('/auth/resend-verification', { email }, false),

    forgotPassword: (email: string) =>
      post<{ message: string }>('/auth/forgot-password', { email }, false),

    validateResetToken: (token: string) =>
      post<{ valid: boolean }>('/auth/validate-reset-token', { token }, false),

    resetPassword: (token: string, password: string) =>
      post<{ message: string }>('/auth/reset-password', { token, password }, false),
  },

  income: {
    list: () => get<Income[]>('/income'),

    create: (body: IncomeInput) => post<Income>('/income', body),

    update: (id: string, body: IncomeInput) => put<Income>(`/income/${id}`, body),

    delete: (id: string) => del<{ message: string }>(`/income/${id}`),

    generateRecurring: () => post<{ created: number }>('/income/generate-recurring'),
  },

  expenses: {
    list: () => get<Expense[]>('/expenses'),

    categories: () => get<Category[]>('/expenses/categories'),

    create: (body: ExpenseInput) => post<Expense>('/expenses', body),

    update: (id: string, body: ExpenseInput) => put<Expense>(`/expenses/${id}`, body),

    delete: (id: string) => del<{ message: string }>(`/expenses/${id}`),

    generateRecurring: () => post<{ created: number }>('/expenses/generate-recurring'),
  },

  budgets: {
    list: () => get<BudgetWithUsage[]>('/budgets'),

    create: (body: { categoryId: string; monthlyLimit: number }) =>
      post<BudgetWithUsage>('/budgets', body),

    update: (id: string, monthlyLimit: number) =>
      put<BudgetWithUsage>(`/budgets/${id}`, { monthlyLimit }),

    delete: (id: string) => del<{ message: string }>(`/budgets/${id}`),
  },

  savings: {
    list: () => get<SavingsGoal[]>('/savings'),

    create: (body: SavingsGoalInput) => post<SavingsGoal>('/savings', body),

    update: (id: string, body: SavingsGoalInput) => put<SavingsGoal>(`/savings/${id}`, body),

    delete: (id: string) => del<{ message: string }>(`/savings/${id}`),

    // These are handled client-side since backend doesn't have these endpoints
    syncMonth: async (year: number, month: number) => {
      return { monthKey: `${year}-${month}`, netSavings: 0, distributed: 0, goalUpdates: [] };
    },
    isSynced: async (_year: number, _month: number) => ({ synced: false, monthKey: '' }),
    getNetSavings: async (_year: number, _month: number) => ({ netSavings: 0 }),
  },

  export: {
    income: async () => {
      const rows = await get<Income[]>('/income');
      const csv = [
        'Date,Source,Amount,Description,Recurring',
        ...rows.map(r => `${r.date},${r.source},${r.amount},${r.description || ''},${r.recurring || ''}`),
      ].join('\n');
      downloadCsv(csv, 'income.csv');
    },
    expenses: async () => {
      const rows = await get<Expense[]>('/expenses');
      const csv = [
        'Date,Title,Category,Amount,Description,Recurring',
        ...rows.map(r => `${r.date},${r.title},${r.category?.name || ''},${r.amount},${r.description || ''},${r.recurring || ''}`),
      ].join('\n');
      downloadCsv(csv, 'expenses.csv');
    },
    incomeXlsx: async () => api.export.income(),
    expensesXlsx: async () => api.export.expenses(),
  },

  profile: {
    get: () => get<User>('/profile'),

    update: (body: { name: string; email: string; currency?: string }) =>
      put<User>('/profile', body),

    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      post<{ message: string }>('/profile/change-password', body),
  },

  avatar: {
    upload: (image: string) => post<User>('/profile/avatar', { image }),
    delete: () => del<User>('/profile/avatar'),
  },

  activity: {
    list: (params?: { limit?: number; offset?: number; action?: string }) => {
      const q = new URLSearchParams();
      if (params?.limit)  q.set('limit',  String(params.limit));
      if (params?.offset) q.set('offset', String(params.offset));
      if (params?.action) q.set('action', params.action);
      const qs = q.toString();
      return get<ActivityHistoryResponse>(`/profile/activity${qs ? '?' + qs : ''}`);
    },
  },

  widgets: {
    getPreferences: () => get<{ preferences: WidgetPreferences | null }>('/profile/widgets'),
    savePreferences: (preferences: WidgetPreferences) =>
      post<{ message: string; preferences: WidgetPreferences }>('/profile/widgets', preferences),
  },

  analytics: {
    summary: () => get<AnalyticsSummary>('/analytics/summary'),
    health:  () => get<HealthScore>('/analytics/health'),
    insights: () => get<{ insights: Insight[] }>('/analytics/insights'),
    report: (params: { type: 'monthly' | 'yearly'; year: number; month?: number }) => {
      const q = new URLSearchParams({ type: params.type, year: String(params.year) });
      if (params.month !== undefined) q.set('month', String(params.month));
      return get<ReportData>(`/analytics/report?${q}`);
    },
  },
};

// ─── Helper ──────────────────────────────────────────────────
function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ─── Types ───────────────────────────────────────────────────
export interface User {
  id: string; name: string; email: string;
  currency?: string; avatarUrl?: string | null;
  createdAt?: string; emailVerified?: boolean; googleId?: string;
}
export interface Category { id: string; name: string; }
export interface Income {
  id: string; userId: string; source: string; amount: number;
  date: string; description?: string; recurring?: string | null;
  createdAt: string; updatedAt: string;
}
export type IncomeInput = {
  source: string; amount: number; date: string;
  description?: string; recurring?: string | null;
};
export interface Expense {
  id: string; userId: string; categoryId: string; title: string;
  amount: number; date: string; description?: string;
  recurring?: string | null; createdAt: string; updatedAt: string;
  category: Category;
}
export type ExpenseInput = {
  title: string; amount: number; categoryId: string; date: string;
  description?: string; recurring?: string | null;
};
export interface Budget {
  id: string; userId: string; categoryId: string;
  monthlyLimit: number; createdAt: string; updatedAt: string;
  category: Category;
}
export interface BudgetWithUsage extends Budget {
  used: number; remaining: number; percentage: number;
}
export interface SavingsGoal {
  id: string; userId: string; name: string;
  targetAmount: number; currentAmount: number;
  deadline?: string | null; createdAt: string; updatedAt: string;
}
export type SavingsGoalInput = {
  name: string; targetAmount: number;
  currentAmount?: number; deadline?: string | null;
};
export interface MonthlySummary {
  label: string; income: number; expenses: number; savings: number;
}
export interface CategoryBreakdown { name: string; total: number; }
export interface AnalyticsSummary {
  summary: MonthlySummary[]; categoryBreakdown: CategoryBreakdown[];
}
export interface HealthScore {
  score: number;
  breakdown: { savingsScore: number; budgetScore: number; goalScore: number; habitScore: number };
  recommendations: string[];
}
export interface Insight { type: string; message: string; }
export interface ReportData {
  totalIncome: number; totalExpenses: number; netSavings: number;
  topCategories: { name: string; total: number; percentage: number }[];
  incomeList: Income[]; expenseList: Expense[];
}
export interface ActivityLog {
  id: string; userId: string; action: string; entity: string;
  entityId?: string | null; description: string;
  metadata?: string | null; createdAt: string;
}
export interface ActivityHistoryResponse {
  logs: ActivityLog[]; total: number; limit: number; offset: number;
}
export interface WidgetPreferences { hidden: string[]; }