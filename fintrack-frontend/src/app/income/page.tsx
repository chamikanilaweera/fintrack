'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { Plus, Pencil, Trash2, Download, Search, RefreshCw, Filter, ChevronDown, TrendingUp, AlertCircle } from 'lucide-react';
import { api, Income } from '@/lib/api';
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
import { useCurrency } from '@/lib/useCurrency';
import { cn } from '@/lib/utils';
import { EmptyState, FilteredEmptyState } from '@/components/ui/empty-state';
import { PageLoadingState } from '@/components/ui/skeleton';
import { ApiErrorMessage, FieldError } from '@/components/ui/error-boundary';

const emptyForm = { source: '', amount: '', date: new Date().toISOString().slice(0, 10), description: '', recurring: '' };
type FormErrors = { source?: string; amount?: string; date?: string };

function validateForm(form: typeof emptyForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.source.trim()) errors.source = 'Income source is required.';
  else if (form.source.trim().length < 2) errors.source = 'Source must be at least 2 characters.';
  if (!form.amount) errors.amount = 'Amount is required.';
  else if (isNaN(Number(form.amount)) || Number(form.amount) <= 0) errors.amount = 'Enter a valid positive amount.';
  if (!form.date) errors.date = 'Date is required.';
  return errors;
}

export default function IncomePage() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const { fmt } = useCurrency();

  const load = useCallback(async () => {
    setLoadError(null);
    try { setIncomes(await api.income.list()); }
    catch (e: unknown) { setLoadError((e as Error).message || 'Failed to load income data.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setEditing(null); setForm(emptyForm); setFormErrors({}); setSaveError(null); setOpen(true); };
  const openEdit = (inc: Income) => {
    setEditing(inc);
    setForm({ source: inc.source, amount: String(inc.amount), date: inc.date.slice(0, 10), description: inc.description || '', recurring: inc.recurring || '' });
    setFormErrors({}); setSaveError(null); setOpen(true);
  };

  const handleSave = async () => {
    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    setSaving(true);
    setSaveError(null);
    try {
      const payload = { source: form.source.trim(), amount: Number(form.amount), date: form.date, description: form.description || undefined, recurring: (form.recurring as 'weekly' | 'monthly') || null };
      if (editing) { await api.income.update(editing.id, payload); toast({ title: 'Income updated', description: `"${payload.source}" has been updated.` }); }
      else { await api.income.create(payload); toast({ title: 'Income added', description: `${fmt(payload.amount)} from "${payload.source}" recorded.` }); }
      setOpen(false); load();
    } catch (e: unknown) {
      const msg = (e as Error).message || 'Failed to save. Please try again.';
      setSaveError(msg);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, source: string) => {
    if (!confirm(`Delete income "${source}"? This cannot be undone.`)) return;
    try { await api.income.delete(id); toast({ title: 'Income deleted' }); load(); }
    catch (e: unknown) { toast({ title: 'Delete failed', description: (e as Error).message, variant: 'destructive' }); }
  };

  const clearFilters = () => { setSearch(''); setDateFrom(''); setDateTo(''); };

  const filtered = useMemo(() => {
    let list = [...incomes];
    if (search) list = list.filter(i => i.source.toLowerCase().includes(search.toLowerCase()) || (i.description || '').toLowerCase().includes(search.toLowerCase()));
    if (dateFrom) list = list.filter(i => i.date >= dateFrom);
    if (dateTo) list = list.filter(i => i.date <= dateTo + 'T23:59:59');
    switch (sortBy) {
      case 'date-asc': list.sort((a, b) => a.date.localeCompare(b.date)); break;
      case 'date-desc': list.sort((a, b) => b.date.localeCompare(a.date)); break;
      case 'amount-desc': list.sort((a, b) => b.amount - a.amount); break;
      case 'amount-asc': list.sort((a, b) => a.amount - b.amount); break;
      case 'source': list.sort((a, b) => a.source.localeCompare(b.source)); break;
    }
    return list;
  }, [incomes, search, sortBy, dateFrom, dateTo]);

  const total = incomes.reduce((s, i) => s + i.amount, 0);
  const hasFilters = !!(search || dateFrom || dateTo);

  if (loading) return <PageLoadingState />;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Income</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Track all your income sources</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button onClick={openNew} size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white">
            <Plus className="w-4 h-4" /><span className="hidden xs:inline">Add Income</span><span className="xs:hidden">Add</span>
          </Button>
          <div className="hidden sm:flex gap-2">
            <Button variant="outline" size="sm" onClick={() => api.export.income()} className="gap-1.5"><Download className="w-3.5 h-3.5" />CSV</Button>
            <Button variant="outline" size="sm" onClick={() => api.export.incomeXlsx()} className="gap-1.5"><Download className="w-3.5 h-3.5" />XLSX</Button>
            <Button variant="outline" size="sm" onClick={async () => {
              try {
                const { created } = await api.income.generateRecurring();
                toast({ title: `Generated ${created} recurring income record${created !== 1 ? 's' : ''}`, description: created === 0 ? 'No new records were due.' : undefined });
                load();
              } catch (e: unknown) { toast({ title: 'Failed to generate', description: (e as Error).message, variant: 'destructive' }); }
            }} className="gap-1.5"><RefreshCw className="w-3.5 h-3.5" />Recurring</Button>
          </div>
        </div>
      </div>

      {loadError && <ApiErrorMessage message={loadError} onRetry={load} />}

      <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
        <CardContent className="p-4 sm:p-6">
          <p className="text-emerald-100 text-sm">Total Income</p>
          <p className="text-3xl sm:text-4xl font-bold mt-1">{fmt(total)}</p>
          <p className="text-emerald-100 text-xs mt-1">{incomes.length} {incomes.length === 1 ? 'entry' : 'entries'}</p>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9 h-10" placeholder="Search by source or notes..." value={search} onChange={e => setSearch(e.target.value)} />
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger><SelectValue placeholder="Sort by" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="date-desc">Date (newest)</SelectItem>
                  <SelectItem value="date-asc">Date (oldest)</SelectItem>
                  <SelectItem value="amount-desc">Amount (high→low)</SelectItem>
                  <SelectItem value="amount-asc">Amount (low→high)</SelectItem>
                  <SelectItem value="source">Source A→Z</SelectItem>
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="text-sm" />
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="text-sm" />
            </div>
            <div className="flex gap-2 mt-3 sm:hidden">
              <Button variant="outline" size="sm" onClick={() => api.export.income()} className="flex-1 gap-1.5 text-xs"><Download className="w-3 h-3" />CSV</Button>
              <Button variant="outline" size="sm" onClick={() => api.export.incomeXlsx()} className="flex-1 gap-1.5 text-xs"><Download className="w-3 h-3" />XLSX</Button>
              <Button variant="outline" size="sm" onClick={async () => {
                const { created } = await api.income.generateRecurring();
                toast({ title: `Generated ${created} records` }); load();
              }} className="flex-1 gap-1.5 text-xs"><RefreshCw className="w-3 h-3" />Recurring</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-0 px-4 sm:px-6">
          <CardTitle className="text-sm sm:text-base">
            All Income {hasFilters && <span className="text-sm text-muted-foreground font-normal ml-2">({filtered.length} results)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-3 px-0 sm:px-6">
          {filtered.length === 0 ? (
            incomes.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title="No income recorded yet"
                description="Start tracking your earnings by adding your first income entry — salary, freelance work, or any other source."
                hint="Tip: You can mark income as recurring to auto-generate monthly or weekly records."
                actions={[{ label: 'Add Your First Income', onClick: openNew, icon: Plus }]}
              />
            ) : (
              <FilteredEmptyState onClear={clearFilters} />
            )
          ) : (
            <div className="divide-y">
              {filtered.map(inc => (
                <div key={inc.id} className="flex items-center gap-3 px-4 sm:px-0 py-3.5 sm:py-4 group">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-bold text-sm flex-shrink-0">
                    {inc.source[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-medium text-sm sm:text-base truncate">{inc.source}</p>
                      {inc.recurring && <Badge variant="secondary" className="text-xs h-5">{inc.recurring}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(inc.date)}{inc.description && ` · ${inc.description}`}</p>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
                    <span className="font-semibold text-emerald-600 text-sm sm:text-base whitespace-nowrap">+{fmt(inc.amount)}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(inc)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600" onClick={() => handleDelete(inc.id, inc.source)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={v => { if (!saving) { setOpen(v); if (!v) { setFormErrors({}); setSaveError(null); } } }}>
        <DialogContent className="max-w-lg w-[95vw] sm:w-full mx-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Income' : 'Add Income'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {saveError && <ApiErrorMessage message={saveError} />}
            <div className="space-y-1.5">
              <Label>Source <span className="text-red-500">*</span></Label>
              <Input placeholder="e.g. Salary, Freelance" value={form.source} onChange={e => { setForm(f => ({ ...f, source: e.target.value })); setFormErrors(fe => ({ ...fe, source: undefined })); }} className={formErrors.source ? 'border-red-500 focus-visible:ring-red-500' : ''} />
              <FieldError message={formErrors.source} />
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
            <div className="space-y-1.5">
              <Label>Description <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Textarea placeholder="Add a note..." value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving} className="flex-1 sm:flex-none">Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-600 text-white">
              {saving ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2 inline-block" />{editing ? 'Updating...' : 'Adding...'}</> : editing ? 'Update Income' : 'Add Income'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
