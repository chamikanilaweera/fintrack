'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Wallet, ArrowRight, Target, PiggyBank,
  Lightbulb, Activity, AlertCircle, CheckCircle2, Info, Settings2,
  Eye, EyeOff, GripVertical, X, LayoutDashboard, Plus
} from 'lucide-react';
import Link from 'next/link';
import { api, Income, Expense, BudgetWithUsage, SavingsGoal, HealthScore, Insight, WidgetPreferences } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ExpensePieChart } from '@/components/charts/ExpensePieChart';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/useCurrency';
import { EmptyState } from '@/components/ui/empty-state';
import { DashboardLoadingState } from '@/components/ui/skeleton';
import { ApiErrorMessage } from '@/components/ui/error-boundary';

const WIDGET_IDS = {
  STATS: 'stats', HEALTH: 'health', INSIGHTS: 'insights',
  EXPENSE_CHART: 'expense_chart', MONTHLY_CHART: 'monthly_chart',
  BUDGETS: 'budgets', GOALS: 'goals', RECENT_TX: 'recent_tx',
  TOP_CATEGORIES: 'top_categories',
} as const;

type WidgetId = typeof WIDGET_IDS[keyof typeof WIDGET_IDS];

const WIDGET_LABELS: Record<WidgetId, string> = {
  stats: 'Balance & Stats', health: 'Financial Health Score', insights: 'Monthly Insights',
  expense_chart: 'Expense Breakdown Chart', monthly_chart: 'Monthly Overview Chart',
  budgets: 'Budget Overview', goals: 'Savings Goals', recent_tx: 'Recent Transactions',
  top_categories: 'Top Spending Categories',
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: 'bg-orange-500', Transport: 'bg-blue-500', Shopping: 'bg-pink-500',
  Bills: 'bg-red-500', Health: 'bg-green-500', Education: 'bg-purple-500',
  Travel: 'bg-cyan-500', Other: 'bg-gray-500',
};

function HealthScoreCard({ score, breakdown, recommendations }: HealthScore) {
  const color = score >= 75 ? 'text-emerald-500' : score >= 50 ? 'text-amber-500' : 'text-red-500';
  const ring = score >= 75 ? 'stroke-emerald-500' : score >= 50 ? 'stroke-amber-500' : 'stroke-red-500';
  const label = score >= 80 ? 'Excellent' : score >= 60 ? 'Good' : score >= 40 ? 'Fair' : 'Needs Work';
  const r = 36, circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" />Financial Health Score
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="relative flex-shrink-0">
            <svg width="88" height="88" viewBox="0 0 96 96" className="w-20 h-20 sm:w-24 sm:h-24">
              <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
              <circle cx="48" cy="48" r={r} fill="none" strokeWidth="8" strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" className={`${ring} -rotate-90 origin-center transition-all`} style={{ transform: 'rotate(-90deg)', transformOrigin: '48px 48px' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-xl sm:text-2xl font-bold ${color}`}>{score}</span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className={`font-semibold ${color} mb-2`}>{label}</p>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Savings Rate</span><span className="font-medium">{breakdown.savingsScore}/40</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Budget Perf.</span><span className="font-medium">{breakdown.budgetScore}/30</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Goal Progress</span><span className="font-medium">{breakdown.goalScore}/20</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Habits</span><span className="font-medium">{breakdown.habitScore}/10</span></div>
            </div>
          </div>
        </div>
        {recommendations.length > 0 && (
          <div className="mt-4 pt-4 border-t space-y-1.5">
            {recommendations.slice(0, 2).map((r, i) => (
              <p key={i} className="text-xs text-muted-foreground flex gap-1.5 items-start">
                <span className="mt-0.5 flex-shrink-0">💡</span>{r}
              </p>
            ))}
          </div>
        )}
        <Link href="/analytics">
          <Button variant="ghost" size="sm" className="mt-3 w-full text-xs text-muted-foreground hover:text-foreground">
            View Full Analytics <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

function InsightsCard({ insights }: { insights: Insight[] }) {
  const icon = (type: string) => {
    if (type === 'positive') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />;
    if (type === 'warning') return <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />;
    return <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />;
  };
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500" />Monthly Insights
        </CardTitle>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="No insights yet"
            description="Add more income and expense records to unlock personalized financial insights."
            size="sm"
          />
        ) : (
          <div className="space-y-2.5">
            {insights.slice(0, 4).map((ins, i) => (
              <div key={i} className="flex gap-2 text-sm">
                {icon(ins.type)}
                <span className="text-muted-foreground leading-snug">{ins.message}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function WidgetCustomizer({ hiddenWidgets, onToggle, onClose }: {
  hiddenWidgets: Set<WidgetId>; onToggle: (id: WidgetId) => void; onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl border shadow-2xl w-full max-w-sm animate-fade-in">
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="font-semibold text-base">Customize Dashboard</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Show or hide widgets</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-full">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {(Object.entries(WIDGET_LABELS) as [WidgetId, string][]).map(([id, label]) => {
            const isHidden = hiddenWidgets.has(id);
            return (
              <button key={id} onClick={() => onToggle(id)} className={cn('w-full flex items-center justify-between p-3 rounded-xl border transition-all text-left', isHidden ? 'bg-muted/40 border-border opacity-60' : 'bg-emerald-500/5 border-emerald-500/20')}>
                <div className="flex items-center gap-3">
                  <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40" />
                  <span className="text-sm font-medium">{label}</span>
                </div>
                <div className={cn('flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full', isHidden ? 'bg-muted text-muted-foreground' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400')}>
                  {isHidden ? <><EyeOff className="w-3 h-3" /> Hidden</> : <><Eye className="w-3 h-3" /> Visible</>}
                </div>
              </button>
            );
          })}
        </div>
        <div className="p-4 border-t">
          <Button onClick={onClose} className="w-full bg-emerald-500 hover:bg-emerald-600 text-white">Done</Button>
        </div>
      </div>
    </div>
  );
}

// Dashboard-wide empty state when there's no data at all
function DashboardWelcome({ onAddIncome, onAddExpense }: { onAddIncome: () => void; onAddExpense: () => void }) {
  return (
    <div className="rounded-2xl border-0 shadow-sm bg-card overflow-hidden">
      {/* Top gradient strip */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600" />
      <div className="p-8 sm:p-12 text-center">
        <div className="relative mx-auto w-24 h-24 mb-6">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 flex items-center justify-center border border-emerald-500/20">
            <LayoutDashboard className="w-11 h-11 text-emerald-500" strokeWidth={1.5} />
          </div>
          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-400/40 animate-pulse" />
          <span className="absolute -bottom-1 -left-1 w-3 h-3 rounded-full bg-teal-400/40 animate-pulse delay-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Welcome to FinTrack!</h2>
        <p className="text-muted-foreground max-w-md mx-auto leading-relaxed mb-8">
          Your financial dashboard is ready. Start by adding your income and expenses — insights, charts, and your health score will appear automatically.
        </p>

        {/* Quick start steps */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-left max-w-lg mx-auto">
          {[
            { step: '1', icon: TrendingUp, label: 'Add Income', desc: 'Record your salary, freelance income, and other earnings.', color: 'emerald', href: '/income' },
            { step: '2', icon: TrendingDown, label: 'Track Expenses', desc: 'Log your spending across categories.', color: 'red', href: '/expenses' },
            { step: '3', icon: Target, label: 'Set Budgets', desc: 'Define monthly limits to control your spending.', color: 'blue', href: '/budgets' },
          ].map(item => (
            <Link key={item.step} href={item.href} className="group p-4 rounded-xl border bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer">
              <div className={`w-8 h-8 rounded-lg bg-${item.color}-500/10 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform`}>
                <item.icon className={`w-4 h-4 text-${item.color}-500`} />
              </div>
              <p className="font-medium text-sm mb-0.5">{item.label}</p>
              <p className="text-xs text-muted-foreground leading-snug">{item.desc}</p>
            </Link>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/income">
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2 shadow-sm shadow-emerald-500/30">
              <Plus className="w-4 h-4" /> Add Income
            </Button>
          </Link>
          <Link href="/expenses">
            <Button variant="outline" className="gap-2">
              <Plus className="w-4 h-4" /> Add Expense
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<BudgetWithUsage[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [health, setHealth] = useState<HealthScore | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hiddenWidgets, setHiddenWidgets] = useState<Set<WidgetId>>(new Set());
  const [customizing, setCustomizing] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const { fmt } = useCurrency();

  const loadData = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const [inc, exp, bud, gol, hlth, ins, widgetPrefs] = await Promise.all([
        api.income.list(), api.expenses.list(), api.budgets.list(), api.savings.list(),
        api.analytics.health(), api.analytics.insights(), api.widgets.getPreferences(),
      ]);
      setIncomes(inc); setExpenses(exp); setBudgets(bud); setGoals(gol);
      setHealth(hlth); setInsights(ins.insights);
      if (widgetPrefs.preferences?.hidden) {
        setHiddenWidgets(new Set(widgetPrefs.preferences.hidden as WidgetId[]));
      }
    } catch (e: unknown) {
      setLoadError((e as Error).message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const toggleWidget = useCallback((id: WidgetId) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const savePreferences = useCallback(async (hidden: Set<WidgetId>) => {
    setPrefsSaving(true);
    try { await api.widgets.savePreferences({ hidden: Array.from(hidden) }); }
    catch { /* silently fail */ } finally { setPrefsSaving(false); }
  }, []);

  const handleCloseCustomizer = useCallback(() => {
    setCustomizing(false);
    savePreferences(hiddenWidgets);
  }, [hiddenWidgets, savePreferences]);

  const isVisible = (id: WidgetId) => !hiddenWidgets.has(id);

  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const balance = totalIncome - totalExpenses;
  const now = new Date();
  const isThisMonth = (d: string) => { const date = new Date(d); return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear(); };
  const monthlyIncome = incomes.filter(i => isThisMonth(i.date)).reduce((s, i) => s + i.amount, 0);
  const monthlyExpenses = expenses.filter(e => isThisMonth(e.date)).reduce((s, e) => s + e.amount, 0);
  const categoryTotals = expenses.reduce((acc, e) => { const name = e.category.name; acc[name] = (acc[name] || 0) + e.amount; return acc; }, {} as Record<string, number>);
  const topCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const recentTransactions = [
    ...incomes.map(i => ({ id: i.id, type: 'income' as const, label: i.source, amount: i.amount, date: i.date })),
    ...expenses.map(e => ({ id: e.id, type: 'expense' as const, label: e.title, sub: e.category.name, amount: e.amount, date: e.date })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  const hasNoData = incomes.length === 0 && expenses.length === 0;

  if (loading) return <DashboardLoadingState />;

  const hiddenCount = hiddenWidgets.size;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Your complete financial overview</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setCustomizing(true)} className="flex items-center gap-1.5 flex-shrink-0 text-xs sm:text-sm">
          <Settings2 className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Customize</span>
          {hiddenCount > 0 && (
            <span className="bg-emerald-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold ml-0.5">{hiddenCount}</span>
          )}
        </Button>
      </div>

      {/* API error */}
      {loadError && (
        <ApiErrorMessage message={loadError} onRetry={loadData} />
      )}

      {/* Dashboard welcome state for brand new users */}
      {!loadError && hasNoData ? (
        <DashboardWelcome onAddIncome={() => {}} onAddExpense={() => {}} />
      ) : (
        <>
          {/* Stats */}
          {isVisible(WIDGET_IDS.STATS) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-500 to-teal-600 text-white sm:col-span-1">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <p className="text-emerald-100 text-sm font-medium">Net Balance</p>
                    <Wallet className="w-4 h-4 text-emerald-200" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-bold">{fmt(balance)}</p>
                  <p className="text-emerald-100 text-xs mt-1">All time</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <p className="text-muted-foreground text-sm">Monthly Income</p>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-emerald-600">{fmt(monthlyIncome)}</p>
                  <p className="text-muted-foreground text-xs mt-1">This month</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between mb-2 sm:mb-3">
                    <p className="text-muted-foreground text-sm">Monthly Expenses</p>
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-red-500">{fmt(monthlyExpenses)}</p>
                  <p className="text-muted-foreground text-xs mt-1">This month</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Health + Insights */}
          {(isVisible(WIDGET_IDS.HEALTH) || isVisible(WIDGET_IDS.INSIGHTS)) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              {isVisible(WIDGET_IDS.HEALTH) && health && <HealthScoreCard {...health} />}
              {isVisible(WIDGET_IDS.INSIGHTS) && <InsightsCard insights={insights} />}
            </div>
          )}

          {/* Charts */}
          {(isVisible(WIDGET_IDS.EXPENSE_CHART) || isVisible(WIDGET_IDS.MONTHLY_CHART)) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
              {isVisible(WIDGET_IDS.EXPENSE_CHART) && (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="pb-2 px-4 sm:px-6">
                    <CardTitle className="text-sm sm:text-base">Expense Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {expenses.length === 0 ? (
                      <EmptyState icon={TrendingDown} title="No expense data" description="Add expenses to see your spending breakdown by category." size="sm" />
                    ) : (
                      <ExpensePieChart expenses={expenses} />
                    )}
                  </CardContent>
                </Card>
              )}
              {isVisible(WIDGET_IDS.MONTHLY_CHART) && (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="pb-2 px-4 sm:px-6">
                    <CardTitle className="text-sm sm:text-base">Monthly Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {incomes.length === 0 && expenses.length === 0 ? (
                      <EmptyState icon={TrendingUp} title="No data yet" description="Your monthly income vs expense chart will appear here once you start tracking." size="sm" />
                    ) : (
                      <MonthlyBarChart incomes={incomes} expenses={expenses} />
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Budget + Goals + Recent Tx */}
          {(isVisible(WIDGET_IDS.BUDGETS) || isVisible(WIDGET_IDS.GOALS) || isVisible(WIDGET_IDS.RECENT_TX)) && (
            <div className={cn('grid gap-3 sm:gap-4',
              [isVisible(WIDGET_IDS.BUDGETS), isVisible(WIDGET_IDS.GOALS), isVisible(WIDGET_IDS.RECENT_TX)].filter(Boolean).length === 3 ? 'grid-cols-1 lg:grid-cols-3'
                : [isVisible(WIDGET_IDS.BUDGETS), isVisible(WIDGET_IDS.GOALS), isVisible(WIDGET_IDS.RECENT_TX)].filter(Boolean).length === 2 ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1'
            )}>
              {isVisible(WIDGET_IDS.BUDGETS) && (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="pb-2 px-4 sm:px-6 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                      <Target className="w-4 h-4 text-emerald-500" />Budgets
                    </CardTitle>
                    <Link href="/budgets"><Button variant="ghost" size="sm" className="h-7 text-xs">View all</Button></Link>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {budgets.length === 0 ? (
                      <EmptyState icon={Target} title="No budgets set" description="Set monthly limits to keep your spending in check." size="sm" actions={[{ label: 'Create Budget', onClick: () => window.location.href = '/budgets' }]} />
                    ) : (
                      <div className="space-y-3">
                        {budgets.slice(0, 4).map(b => (
                          <div key={b.id}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium">{b.category.name}</span>
                              <span className={b.percentage > 90 ? 'text-red-500' : 'text-muted-foreground'}>{b.percentage}%</span>
                            </div>
                            <Progress value={Math.min(100, b.percentage)} className="h-1.5" />
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              {isVisible(WIDGET_IDS.GOALS) && (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="pb-2 px-4 sm:px-6 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                      <PiggyBank className="w-4 h-4 text-emerald-500" />Goals
                    </CardTitle>
                    <Link href="/savings"><Button variant="ghost" size="sm" className="h-7 text-xs">View all</Button></Link>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {goals.length === 0 ? (
                      <EmptyState icon={PiggyBank} title="No savings goals" description="Create a goal to start working toward what matters." size="sm" actions={[{ label: 'Add Goal', onClick: () => window.location.href = '/savings' }]} />
                    ) : (
                      <div className="space-y-3">
                        {goals.slice(0, 3).map(g => {
                          const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
                          return (
                            <div key={g.id}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="font-medium truncate">{g.name}</span>
                                <span className="text-muted-foreground ml-2 flex-shrink-0">{pct}%</span>
                              </div>
                              <Progress value={pct} className="h-1.5" />
                              <p className="text-xs text-muted-foreground mt-0.5">{fmt(g.currentAmount)} / {fmt(g.targetAmount)}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
              {isVisible(WIDGET_IDS.RECENT_TX) && (
                <Card className="border-0 shadow-sm">
                  <CardHeader className="pb-2 px-4 sm:px-6">
                    <CardTitle className="text-sm sm:text-base">Recent Transactions</CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 sm:px-6">
                    {recentTransactions.length === 0 ? (
                      <EmptyState icon={Wallet} title="No transactions" description="Your most recent income and expense entries will appear here." size="sm" />
                    ) : (
                      <div className="space-y-2.5">
                        {recentTransactions.map(tx => (
                          <div key={tx.id + tx.type} className="flex items-center gap-2.5">
                            <div className={cn('w-1.5 h-8 rounded-full flex-shrink-0', tx.type === 'income' ? 'bg-emerald-500' : 'bg-red-400')} />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{tx.label}</p>
                              <p className="text-xs text-muted-foreground">{formatDate(tx.date)}</p>
                            </div>
                            <span className={cn('text-xs font-bold flex-shrink-0', tx.type === 'income' ? 'text-emerald-600' : 'text-red-500')}>
                              {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Top Categories */}
          {isVisible(WIDGET_IDS.TOP_CATEGORIES) && (
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 px-4 sm:px-6">
                <CardTitle className="text-sm sm:text-base">Top Spending Categories</CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6">
                {topCategories.length === 0 ? (
                  <EmptyState icon={TrendingDown} title="No spending data" description="Add expenses to see your top categories." size="sm" />
                ) : (
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3">
                    {topCategories.map(([name, amount]) => (
                      <div key={name} className="flex flex-col items-center gap-1 p-2.5 sm:p-3 rounded-xl bg-muted/40">
                        <div className={cn('w-2.5 h-2.5 rounded-full', CATEGORY_COLORS[name] || 'bg-gray-400')} />
                        <p className="text-xs font-medium text-center leading-tight">{name}</p>
                        <p className="text-xs sm:text-sm font-bold">{fmt(amount)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {customizing && <WidgetCustomizer hiddenWidgets={hiddenWidgets} onToggle={toggleWidget} onClose={handleCloseCustomizer} />}
    </div>
  );
}
