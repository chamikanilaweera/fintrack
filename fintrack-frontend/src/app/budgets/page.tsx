'use client';
import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle, Target, TrendingDown, Wallet } from 'lucide-react';
import { api, BudgetWithUsage, Category } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/useCurrency';
import { EmptyState } from '@/components/ui/empty-state';
import { PageLoadingState } from '@/components/ui/skeleton';
import { ApiErrorMessage, FieldError } from '@/components/ui/error-boundary';

type FormErrors = { categoryId?: string; monthlyLimit?: string };

function validateForm(form: { categoryId: string; monthlyLimit: string }, editing: boolean): FormErrors {
  const errors: FormErrors = {};
  if (!editing && !form.categoryId) errors.categoryId = 'Please select a category.';
  if (!form.monthlyLimit) errors.monthlyLimit = 'Monthly limit is required.';
  else if (isNaN(Number(form.monthlyLimit)) || Number(form.monthlyLimit) <= 0) errors.monthlyLimit = 'Enter a valid positive amount.';
  return errors;
}

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<BudgetWithUsage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetWithUsage | null>(null);
  const [form, setForm] = useState({ categoryId: '', monthlyLimit: '' });
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { fmt } = useCurrency();

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [b, cats] = await Promise.all([api.budgets.list(), api.expenses.categories()]);
      setBudgets(b); setCategories(cats);
    } catch (e: unknown) {
      setLoadError((e as Error).message || 'Failed to load budgets.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ categoryId: '', monthlyLimit: '' });
    setFormErrors({});
    setSaveError(null);
    setOpen(true);
  };

  const openEdit = (b: BudgetWithUsage) => {
    setEditing(b);
    setForm({ categoryId: b.categoryId, monthlyLimit: String(b.monthlyLimit) });
    setFormErrors({});
    setSaveError(null);
    setOpen(true);
  };

  const handleSave = async () => {
    const errors = validateForm(form, !!editing);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({}); setSaving(true); setSaveError(null);
    try {
      if (editing) {
        await api.budgets.update(editing.id, Number(form.monthlyLimit));
        toast({ title: 'Budget updated', description: `Monthly limit updated to ${fmt(Number(form.monthlyLimit))}.` });
      } else {
        await api.budgets.create({ categoryId: form.categoryId, monthlyLimit: Number(form.monthlyLimit) });
        const cat = categories.find(c => c.id === form.categoryId);
        toast({ title: 'Budget created', description: `${cat?.name} budget set to ${fmt(Number(form.monthlyLimit))}/month.` });
      }
      setOpen(false); load();
    } catch (e: unknown) {
      setSaveError((e as Error).message || 'Failed to save budget. Please try again.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, categoryName: string) => {
    if (!confirm(`Delete the "${categoryName}" budget? This cannot be undone.`)) return;
    try {
      await api.budgets.delete(id);
      toast({ title: 'Budget deleted' });
      load();
    } catch (e: unknown) {
      toast({ title: 'Delete failed', description: (e as Error).message, variant: 'destructive' });
    }
  };

  const usedCategoryIds = budgets.map(b => b.categoryId);
  const availableCategories = categories.filter(c => !usedCategoryIds.includes(c.id) || editing?.categoryId === c.id);
  const totalLimit = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
  const totalUsed = budgets.reduce((s, b) => s + b.used, 0);

  if (loading) return <PageLoadingState />;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Budgets</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Set monthly limits per category</p>
        </div>
        <Button onClick={openNew} size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white flex-shrink-0">
          <Plus className="w-4 h-4" /><span className="hidden xs:inline">Add Budget</span><span className="xs:hidden">Add</span>
        </Button>
      </div>

      {loadError && <ApiErrorMessage message={loadError} onRetry={load} />}

      {budgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Total Budget</p>
                <Wallet className="w-4 h-4 text-muted-foreground" />
              </div>
              <p className="text-xl sm:text-2xl font-bold">{fmt(totalLimit)}</p>
              <p className="text-xs text-muted-foreground mt-1">across {budgets.length} {budgets.length === 1 ? 'category' : 'categories'}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Spent This Month</p>
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-red-500">{fmt(totalUsed)}</p>
              <p className="text-xs text-muted-foreground mt-1">{totalLimit > 0 ? Math.round((totalUsed / totalLimit) * 100) : 0}% of total budget</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Remaining</p>
                <Target className="w-4 h-4 text-emerald-500" />
              </div>
              <p className={cn('text-xl sm:text-2xl font-bold', totalLimit - totalUsed < 0 ? 'text-red-500' : 'text-emerald-500')}>
                {fmt(Math.max(0, totalLimit - totalUsed))}
              </p>
              <p className="text-xs text-muted-foreground mt-1">budget remaining</p>
            </CardContent>
          </Card>
        </div>
      )}

      {budgets.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={Target}
              title="No budgets set yet"
              description="Create monthly spending limits for your expense categories to take control of your finances."
              hint="Start with your biggest spending categories like Food, Transport, or Shopping."
              actions={[{ label: 'Create Your First Budget', onClick: openNew, icon: Plus }]}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {budgets.map(b => (
            <Card key={b.id} className="border-0 shadow-sm">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-base sm:text-lg">{b.category.name}</h3>
                    <p className="text-sm text-muted-foreground">Monthly limit: {fmt(b.monthlyLimit)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {b.percentage >= 90 && (
                      <Badge className={cn('mr-1 text-xs', b.percentage >= 100 ? 'bg-red-500/10 text-red-600 border-red-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20')}>
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        {b.percentage >= 100 ? 'Over budget' : 'Near limit'}
                      </Badge>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(b)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => handleDelete(b.id, b.category.name)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                <Progress
                  value={b.used} max={b.monthlyLimit}
                  indicatorClassName={cn(b.percentage >= 100 ? 'bg-red-500' : b.percentage >= 80 ? 'bg-amber-500' : 'bg-emerald-500')}
                  className="h-2.5 mb-3"
                />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Spent: <span className="font-medium text-foreground">{fmt(b.used)}</span></span>
                  <span className={cn('font-medium', b.percentage >= 100 ? 'text-red-500' : 'text-emerald-600')}>{b.percentage}% used</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {b.remaining > 0 ? `${fmt(b.remaining)} remaining` : `${fmt(Math.abs(b.monthlyLimit - b.used))} over budget`}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={v => { if (!saving) { setOpen(v); if (!v) { setFormErrors({}); setSaveError(null); } } }}>
        <DialogContent className="max-w-sm w-[95vw] sm:w-full mx-auto overflow-visible">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Budget' : 'Add Budget'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {saveError && <ApiErrorMessage message={saveError} />}
            <div className="space-y-1.5">
              <Label>Category <span className="text-red-500">*</span></Label>
              <Select
                value={form.categoryId}
                onValueChange={v => { setForm(f => ({ ...f, categoryId: v })); setFormErrors(fe => ({ ...fe, categoryId: undefined })); }}
                disabled={!!editing}
                modal={false}
              >
                <SelectTrigger className={formErrors.categoryId ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent position="popper" sideOffset={4} className="z-[300]">
                  {availableCategories.length === 0
                    ? <SelectItem value="_none" disabled>All categories have budgets</SelectItem>
                    : availableCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)
                  }
                </SelectContent>
              </Select>
              <FieldError message={formErrors.categoryId} />
              {editing && <p className="text-xs text-muted-foreground">Category cannot be changed when editing.</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Monthly Limit <span className="text-red-500">*</span></Label>
              <Input
                type="number" min="1" step="0.01" placeholder="500.00"
                value={form.monthlyLimit}
                onChange={e => { setForm(f => ({ ...f, monthlyLimit: e.target.value })); setFormErrors(fe => ({ ...fe, monthlyLimit: undefined })); }}
                className={formErrors.monthlyLimit ? 'border-red-500 focus-visible:ring-red-500' : ''}
              />
              <FieldError message={formErrors.monthlyLimit} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving} className="flex-1 sm:flex-none">Cancel</Button>
            <Button
              onClick={handleSave}
              disabled={saving || (!editing && availableCategories.length === 0)}
              className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-600 text-white"
            >
              {saving
                ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2 inline-block" />Saving...</>
                : editing ? 'Update Budget' : 'Create Budget'
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}