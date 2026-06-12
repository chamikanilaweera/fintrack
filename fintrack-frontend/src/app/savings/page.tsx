'use client';
import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, Trophy, Clock, PiggyBank, Target, Sparkles, Info } from 'lucide-react';
import { api, SavingsGoal } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/useCurrency';
import { EmptyState } from '@/components/ui/empty-state';
import { PageLoadingState } from '@/components/ui/skeleton';
import { ApiErrorMessage, FieldError } from '@/components/ui/error-boundary';

const emptyForm = { name: '', targetAmount: '', deadline: '' };
type FormErrors = { name?: string; targetAmount?: string };

function validateForm(form: typeof emptyForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = 'Goal name is required.';
  else if (form.name.trim().length < 2) errors.name = 'Name must be at least 2 characters.';
  if (!form.targetAmount) errors.targetAmount = 'Target amount is required.';
  else if (isNaN(Number(form.targetAmount)) || Number(form.targetAmount) <= 0) errors.targetAmount = 'Enter a valid positive amount.';
  return errors;
}

function getDaysLeft(deadline: string | null | undefined): number | null {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function SavingsPage() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { fmt } = useCurrency();

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setGoals(await api.savings.list());
    } catch (e: unknown) {
      setLoadError((e as Error).message || 'Failed to load savings goals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null); setForm(emptyForm);
    setFormErrors({}); setSaveError(null); setOpen(true);
  };
  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setForm({ name: g.name, targetAmount: String(g.targetAmount), deadline: g.deadline ? g.deadline.slice(0, 10) : '' });
    setFormErrors({}); setSaveError(null); setOpen(true);
  };

  const handleSave = async () => {
    const errors = validateForm(form);
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({}); setSaving(true); setSaveError(null);
    try {
      const payload = {
        name: form.name.trim(),
        targetAmount: Number(form.targetAmount),
        deadline: form.deadline || null,
      };
      if (editing) {
        await api.savings.update(editing.id, payload);
        toast({ title: 'Goal updated', description: `"${payload.name}" has been updated.` });
      } else {
        await api.savings.create(payload);
        toast({ title: 'Goal created!', description: `Your "${payload.name}" goal has been set.` });
      }
      setOpen(false); load();
    } catch (e: unknown) {
      setSaveError((e as Error).message || 'Failed to save. Please try again.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete goal "${name}"? This cannot be undone.`)) return;
    try { await api.savings.delete(id); toast({ title: 'Goal deleted' }); load(); }
    catch (e: unknown) { toast({ title: 'Delete failed', description: (e as Error).message, variant: 'destructive' }); }
  };

  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const completed = goals.filter(g => g.currentAmount >= g.targetAmount).length;

  if (loading) return <PageLoadingState />;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Savings Goals</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">Track progress toward your financial targets</p>
        </div>
        <Button onClick={openNew} size="sm" className="gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white flex-shrink-0">
          <Plus className="w-4 h-4" />New Goal
        </Button>
      </div>

      {loadError && <ApiErrorMessage message={loadError} onRetry={load} />}

      {/* Info banner */}
      {goals.length > 0 && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/5 border border-blue-500/15 text-xs text-muted-foreground">
          <Info className="w-3.5 h-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
          <span>Goal progress is automatically calculated from your <strong>total Income − Expenses</strong>. Add or update income/expenses to see progress update here in real time.</span>
        </div>
      )}

      {/* Overview cards */}
      {goals.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Total Saved</p>
                <PiggyBank className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-600">{fmt(totalSaved)}</p>
              <p className="text-xs text-muted-foreground mt-1">of {fmt(totalTarget)} target</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Goals Completed</p>
                <Trophy className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-xl sm:text-2xl font-bold">{completed} / {goals.length}</p>
              <p className="text-xs text-muted-foreground mt-1">goals reached</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Still Needed</p>
                <Target className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-xl sm:text-2xl font-bold">{fmt(Math.max(0, totalTarget - totalSaved))}</p>
              <p className="text-xs text-muted-foreground mt-1">to reach all goals</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Goal cards */}
      {goals.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={PiggyBank}
              title="No savings goals yet"
              description="Set financial targets and watch them auto-update as you add income and expenses."
              hint="Your net savings (Income − Expenses) automatically fills your goals."
              actions={[{ label: 'Create Your First Goal', onClick: openNew, icon: Sparkles }]}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {goals.map(g => {
            const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
            const daysLeft = getDaysLeft(g.deadline);
            const done = g.currentAmount >= g.targetAmount;
            return (
              <Card key={g.id} className={cn('border-0 shadow-sm', done && 'ring-1 ring-emerald-500/30')}>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                        done ? 'bg-emerald-500/20 text-emerald-600' : 'bg-blue-500/10 text-blue-600')}>
                        {done ? <Trophy className="w-5 h-5" /> : <span className="text-lg font-bold">{g.name[0]?.toUpperCase()}</span>}
                      </div>
                      <div>
                        <h3 className="font-semibold">{g.name}</h3>
                        {g.deadline && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {done ? 'Completed' : daysLeft !== null && daysLeft < 0 ? 'Overdue' : `${daysLeft}d left`}
                            {' · '}{formatDate(g.deadline)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {done && <Badge className="mr-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">Reached! 🎉</Badge>}
                      {!done && daysLeft !== null && daysLeft < 0 && <Badge className="mr-1 bg-red-500/10 text-red-600 border-red-500/20 text-xs">Overdue</Badge>}
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(g)}><Pencil className="w-3.5 h-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => handleDelete(g.id, g.name)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                  <Progress
                    value={g.currentAmount}
                    max={g.targetAmount}
                    indicatorClassName={done ? 'bg-emerald-500' : pct > 60 ? 'bg-blue-500' : 'bg-indigo-400'}
                    className="h-2.5 mb-3"
                  />
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Saved: <span className="font-semibold text-foreground">{fmt(g.currentAmount)}</span></span>
                    <span className={cn('font-semibold', done ? 'text-emerald-600' : 'text-blue-600')}>{pct}%</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Target: {fmt(g.targetAmount)}{!done && ` · ${fmt(g.targetAmount - g.currentAmount)} to go`}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={v => { if (!saving) { setOpen(v); if (!v) { setFormErrors({}); setSaveError(null); } } }}>
        <DialogContent className="max-w-sm w-[95vw] sm:w-full mx-auto">
          <DialogHeader><DialogTitle>{editing ? 'Edit Goal' : 'New Savings Goal'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {saveError && <ApiErrorMessage message={saveError} />}
            <div className="space-y-1.5">
              <Label>Goal Name <span className="text-red-500">*</span></Label>
              <Input
                placeholder="e.g. Emergency Fund, Vacation"
                value={form.name}
                onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setFormErrors(fe => ({ ...fe, name: undefined })); }}
                className={formErrors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}
              />
              <FieldError message={formErrors.name} />
            </div>
            <div className="space-y-1.5">
              <Label>Target Amount <span className="text-red-500">*</span></Label>
              <Input
                type="number" min="1" step="0.01" placeholder="5000.00"
                value={form.targetAmount}
                onChange={e => { setForm(f => ({ ...f, targetAmount: e.target.value })); setFormErrors(fe => ({ ...fe, targetAmount: undefined })); }}
                className={formErrors.targetAmount ? 'border-red-500 focus-visible:ring-red-500' : ''}
              />
              <FieldError message={formErrors.targetAmount} />
              <p className="text-xs text-muted-foreground">Progress auto-calculated from Income − Expenses.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Deadline <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving} className="flex-1 sm:flex-none">Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-600 text-white">
              {saving
                ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin mr-2 inline-block" />Saving...</>
                : editing ? 'Update Goal' : 'Create Goal'
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}