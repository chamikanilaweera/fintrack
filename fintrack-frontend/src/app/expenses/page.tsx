'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { Plus, Pencil, Trash2, Download, Search, RefreshCw, Filter, ChevronDown, TrendingDown } from 'lucide-react';
import { api, Expense, Category } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/useCurrency';
import { EmptyState, FilteredEmptyState } from '@/components/ui/empty-state';
import { PageLoadingState } from '@/components/ui/skeleton';
import { ApiErrorMessage, FieldError } from '@/components/ui/error-boundary';

const CATEGORY_COLORS: Record<string, string> = {
  Food: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Transport: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Shopping: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  Bills: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Health: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  Education: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  Travel: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  Other: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
};

const emptyForm = { title: '', amount: '', categoryId: '', date: new Date().toISOString().slice(0, 10), description: '', recurring: '' };
type FormErrors = { title?: string; amount?: string; categoryId?: string; date?: string };

function validateForm(form: typeof emptyForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.title.trim()) errors.title = 'Title is required.';
  else if (form.title.trim().length < 2) errors.title = 'Title must be at least 2 characters.';
  if (!form.amount) errors.amount = 'Amount is required.';
  else if (isNaN(Number(form.amount)) || Number(form.amount) <= 0) errors.amount = 'Enter a valid positive amount.';
  if (!form.categoryId) errors.categoryId = 'Please select a category.';
  if (!form.date) errors.date = 'Date is required.';
  return errors;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [filterCategory, setFilterCategory] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const { fmt } = useCurrency();

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [exp, cats] = await Promise.all([api.expenses.list(), api.expenses.categories()]);
      setExpenses(exp); setCategories(cats);
    } catch (e: unknown) {
      setLoadError((e as Error).message || 'Failed to load expenses.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setEditing(null); setForm(emptyForm); setFormErrors({}); setSaveError(null); setOpen(true); };
  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setForm({ title: exp.title, amount: String(exp.amount), categoryId: exp.categoryId, date: exp.date.slice(0, 10), description: exp.description || '', recurring: exp.recurring || '' });
    setFormErrors({}); setSaveError(null); setOpen(true);
  };

  const handleSave = async () => {
    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    setSaving(true); setSaveError(null);
    try {
      const payload = { title: form.title.trim(), amount: Number(form.amount), categoryId: form.categoryId, date: form.date, description: form.description || undefined, recurring: (form.recurring as 'weekly' | 'monthly') || null };
      if (editing) { await api.expenses.update(editing.id, payload); toast({ title: 'Expense updated', description: `"${payload.title}" has been updated.` }); }
      else { await api.expenses.create(payload); toast({ title: 'Expense added', description: `${fmt(payload.amount)} for "${payload.title}" recorded.` }); }
      setOpen(false); load();
    } catch (e: unknown) {
      setSaveError((e as Error).message || 'Failed to save. Please try again.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete expense "${title}"? This cannot be undone.`)) return;
    try { await api.expenses.delete(id); toast({ title: 'Expense deleted' }); load(); }
    catch (e: unknown) { toast({ title: 'Delete failed', description: (e as Error).message, variant: 'destructive' }); }
  };

  const clearFilters = () => { setSearch(''); setFilterCategory('all'); setDateFrom(''); setDateTo(''); };

  const filtered = useMemo(() => {
    let list = [...expenses];
    if (search) list = list.filter(e => e.title.toLowerCase().includes(search.toLowerCase()) || (e.description || '').toLowerCase().includes(search.toLowerCase()));
    if (filterCategory && filterCategory !== 'all') list = list.filter(e => e.categoryId === filterCategory);
    if (dateFrom) list = list.filter(e => e.date >= dateFrom);
    if (dateTo) list = list.filter(e => e.date <= dateTo + 'T23:59:59');
    switch (sortBy) {
      case 'date-asc': list.sort((a, b) => a.date.localeCompare(b.date)); break;
      case 'date-desc': list.sort((a, b) => b.date.localeCompare(a.date)); break;
      case 'amount-desc': list.sort((a, b) => b.amount - a.amount); break;
      case 'amount-asc': list.sort((a, b) => a.amount - b.amount); break;
      case 'title': list.sort((a, b) => a.title.localeCompare(b.title)); break;
    }
    return list;
  }, [expenses, search, sortBy, filterCategory, dateFrom, dateTo]);

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const hasFilters = !!(search || filterCategory !== 'all' || dateFrom || dateTo);

  if (loading) return <PageLoadingState />;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Expenses</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Track and categorize your spending</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button onClick={openNew} size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white">
            <Plus className="w-4 h-4" /><span className="hidden xs:inline">Add Expense</span><span className="xs:hidden">Add</span>
          </Button>
          <div className="hidden sm:flex gap-2">
            <Button variant="outline" size="sm" onClick={() => api.export.expenses()} className="gap-1.5"><Download className="w-3.5 h-3.5" />CSV</Button>
            <Button variant="outline" size="sm" onClick={() => api.export.expensesXlsx()} className="gap-1.5"><Download className="w-3.5 h-3.5" />XLSX</Button>
            <Button variant="outline" size="sm" onClick={async () => {
              try {
                const { created } = await api.expenses.generateRecurring();
                toast({ title: `Generated ${created} recurring expense${created !== 1 ? 's' : ''}`, description: created === 0 ? 'No new records were due.' : undefined });
                load();
              } catch (e: unknown) { toast({ title: 'Failed to generate', description: (e as Error).message, variant: 'destructive' }); }
            }} className="gap-1.5"><RefreshCw className="w-3.5 h-3.5" />Recurring</Button>
          </div>
        </div>
      </div>

      {loadError && <ApiErrorMessage message={loadError} onRetry={load} />}

      <Card className="border-0 shadow-sm bg-gradient-to-br from-red-500 to-rose-600 text-white">
        <CardContent className="p-4 sm:p-6">
          <p className="text-red-100 text-sm">Total Expenses</p>
          <p className="text-3xl sm:text-4xl font-bold mt-1">{fmt(total)}</p>
          <p className="text-red-100 text-xs mt-1">{expenses.length} {expenses.length === 1 ? 'entry' : 'entries'}</p>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9 h-10" placeholder="Search expenses..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className={cn('h-10 gap-1.5 px-3', hasFilters && 'border-emerald-500 text-emerald-600')}>
          <Filter className="w-3.5 h-3.5" /><span className="hidden xs:inline">Filters</span>
          {hasFilters && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
          <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', showFilters && 'rotate-180')} />
        </Button>
      </div>

      {showFilters && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger><SelectValue placeholder="Sort by" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="date-desc">Date (newest)</SelectItem>
                  <SelectItem value="date-asc">Date (oldest)</SelectItem>
                  <SelectItem value="amount-desc">Amount (high→low)</SelectItem>
                  <SelectItem value="amount-asc">Amount (low→high)</SelectItem>
                  <SelectItem value="title">Title A→Z</SelectItem>
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="text-sm" />
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="text-sm" />
            </div>
            <div className="flex gap-2 mt-3 sm:hidden">
              <Button variant="outline" size="sm" onClick={() => api.export.expenses()} className="flex-1 gap-1.5 text-xs"><Download className="w-3 h-3" />CSV</Button>
              <Button variant="outline" size="sm" onClick={() => api.export.expensesXlsx()} className="flex-1 gap-1.5 text-xs"><Download className="w-3 h-3" />XLSX</Button>
              <Button variant="outline" size="sm" onClick={async () => {
                const { created } = await api.expenses.generateRecurring();
                toast({ title: `Generated ${created} records` }); load();
              }} className="flex-1 gap-1.5 text-xs"><RefreshCw className="w-3 h-3" />Recurring</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-0 px-4 sm:px-6">
          <CardTitle className="text-sm sm:text-base">
            All Expenses {hasFilters && <span className="text-sm text-muted-foreground font-normal ml-2">({filtered.length} results)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-3 px-0 sm:px-6">
          {filtered.length === 0 ? (
            expenses.length === 0 ? (
              <EmptyState
                icon={TrendingDown}
                title="No expenses recorded yet"
                description="Start logging your spending to understand where your money goes and stay within your budget."
                hint="Tip: Categorize each expense to unlock detailed spending charts and insights."
                actions={[{ label: 'Add Your First Expense', onClick: openNew, icon: Plus }]}
              />
            ) : (
              <FilteredEmptyState onClear={clearFilters} />
            )
          ) : (
            <div className="divide-y">
              {filtered.map(exp => (
                <div key={exp.id} className="flex items-center gap-3 px-4 sm:px-0 py-3.5 sm:py-4 group">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500 font-bold text-sm flex-shrink-0">
                    {exp.title[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-medium text-sm sm:text-base">{exp.title}</p>
                      <span className={cn('text-xs px-1.5 py-0.5 rounded-full font-medium', CATEGORY_COLORS[exp.category.name] || CATEGORY_COLORS['Other'])}>
                        {exp.category.name}
                      </span>
                      {exp.recurring && <Badge variant="secondary" className="text-xs h-5">{exp.recurring}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(exp.date)}{exp.description && ` · ${exp.description}`}</p>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
                    <span className="font-semibold text-red-500 text-sm sm:text-base whitespace-nowrap">-{fmt(exp.amount)}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(exp)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600" onClick={() => handleDelete(exp.id, exp.title)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={v => { if (!saving) { setOpen(v); if (!v) { setFormErrors({}); setSaveError(null); } } }}>
        <DialogContent className="max-w-lg w-[95vw] sm:w-full mx-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Expense' : 'Add Expense'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {saveError && <ApiErrorMessage message={saveError} />}
            <div className="space-y-1.5">
              <Label>Title <span className="text-red-500">*</span></Label>
              <Input placeholder="e.g. Grocery Shopping" value={form.title} onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setFormErrors(fe => ({ ...fe, title: undefined })); }} className={formErrors.title ? 'border-red-500 focus-visible:ring-red-500' : ''} />
              <FieldError message={formErrors.title} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5">
                <Label>Amount <span className="text-red-500">*</span></Label>
                <Input type="number" step="0.01" min="0" placeholder="0.00" value={form.amount} onChange={e => { setForm(f => ({ ...f, amount: e.target.value })); setFormErrors(fe => ({ ...fe, amount: undefined })); }} className={formErrors.amount ? 'border-red-500 focus-visible:ring-red-500' : ''} />
                <FieldError message={formErrors.amount} />
              </div>
              <div className="space-y-1.5">
                <Label>Date <span className="text-red-500">*</span></Label>
                <Input type="date" value={form.date} onChange={e => { setForm(f => ({ ...f, date: e.target.value })); setFormErrors(fe => ({ ...fe, date: undefined })); }} className={formErrors.date ? 'border-red-500 focus-visible:ring-red-500' : ''} />
                <FieldError message={formErrors.date} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5">
                <Label>Category <span className="text-red-500">*</span></Label>
                <Select value={form.categoryId} onValueChange={v => { setForm(f => ({ ...f, categoryId: v })); setFormErrors(fe => ({ ...fe, categoryId: undefined })); }}>
                  <SelectTrigger className={formErrors.categoryId ? 'border-red-500' : ''}><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
                <FieldError message={formErrors.categoryId} />
              </div>
              <div className="space-y-1.5">
                <Label>Recurring</Label>
                <Select value={form.recurring} onValueChange={v => setForm(f => ({ ...f, recurring: v === 'none' ? '' : v }))}>
                  <SelectTrigger><SelectValue placeholder="Not recurring" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not recurring</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Textarea placeholder="Add a note..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving} className="flex-1 sm:flex-none">Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-600 text-white">
              {saving ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2 inline-block" />{editing ? 'Updating...' : 'Adding...'}</> : editing ? 'Update Expense' : 'Add Expense'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
