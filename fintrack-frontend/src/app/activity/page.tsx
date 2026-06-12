'use client';
import { useEffect, useState } from 'react';
import { api, ActivityLog } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LogIn, TrendingUp, TrendingDown, Target, User, Image, ChevronLeft, ChevronRight, Clock, Activity
} from 'lucide-react';

const ACTION_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  LOGIN:            { label: 'Login',          icon: LogIn,       color: 'text-blue-600',    bg: 'bg-blue-500/10' },
  INCOME_CREATED:   { label: 'Income Added',   icon: TrendingUp,  color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
  INCOME_UPDATED:   { label: 'Income Updated', icon: TrendingUp,  color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  INCOME_DELETED:   { label: 'Income Deleted', icon: TrendingUp,  color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  EXPENSE_CREATED:  { label: 'Expense Added',  icon: TrendingDown, color: 'text-red-600',   bg: 'bg-red-500/10' },
  EXPENSE_UPDATED:  { label: 'Expense Updated',icon: TrendingDown, color: 'text-red-500',   bg: 'bg-red-500/10' },
  EXPENSE_DELETED:  { label: 'Expense Deleted',icon: TrendingDown, color: 'text-red-400',   bg: 'bg-red-500/10' },
  BUDGET_CREATED:   { label: 'Budget Set',     icon: Target,      color: 'text-purple-600',  bg: 'bg-purple-500/10' },
  BUDGET_UPDATED:   { label: 'Budget Updated', icon: Target,      color: 'text-purple-500',  bg: 'bg-purple-500/10' },
  BUDGET_DELETED:   { label: 'Budget Deleted', icon: Target,      color: 'text-purple-400',  bg: 'bg-purple-500/10' },
  AVATAR_UPLOADED:  { label: 'Avatar Updated', icon: Image,       color: 'text-orange-600',  bg: 'bg-orange-500/10' },
  AVATAR_DELETED:   { label: 'Avatar Removed', icon: Image,       color: 'text-orange-400',  bg: 'bg-orange-500/10' },
  PROFILE_UPDATED:  { label: 'Profile Updated',icon: User,        color: 'text-gray-600',    bg: 'bg-gray-500/10' },
};

const FILTER_OPTIONS = [
  { value: '', label: 'All Activity' },
  { value: 'LOGIN', label: 'Logins' },
  { value: 'INCOME_CREATED', label: 'Income Added' },
  { value: 'EXPENSE_CREATED', label: 'Expenses Added' },
  { value: 'EXPENSE_UPDATED', label: 'Expense Updates' },
  { value: 'BUDGET_CREATED', label: 'Budget Changes' },
  { value: 'BUDGET_UPDATED', label: 'Budget Updates' },
];

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

function formatDateTime(date: string): string {
  return new Date(date).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

const PAGE_SIZE = 20;

export default function ActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(0);
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    api.activity.list({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, action: filter || undefined })
      .then(r => { setLogs(r.logs); setTotal(r.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, filter]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold">Activity History</h1>
        <p className="text-muted-foreground mt-1">Track all actions in your account</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Events', value: total, icon: Activity, color: 'text-emerald-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-xl font-bold">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => setFilter(opt.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === opt.value
                ? 'bg-emerald-500 text-white'
                : 'bg-muted text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Activity list */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Events</CardTitle>
          <CardDescription>{total} total events{filter ? ` · filtered` : ''}</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading activity...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-center">
              <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-sm text-muted-foreground">No activity yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {logs.map((log, idx) => {
                const cfg = ACTION_CONFIG[log.action] ?? { label: log.action, icon: Clock, color: 'text-gray-500', bg: 'bg-gray-500/10' };
                const Icon = cfg.icon;
                return (
                  <div key={log.id} className="flex items-start gap-4 px-6 py-4 hover:bg-muted/30 transition-colors">
                    <div className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${cfg.bg}`}>
                      <Icon className={`w-4 h-4 ${cfg.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{cfg.label}</span>
                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{log.entity}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5 truncate">{log.description}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground" title={formatDateTime(log.createdAt)}>
                        {timeAgo(log.createdAt)}
                      </p>
                      <p className="text-xs text-muted-foreground/60 mt-0.5 hidden sm:block">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t">
              <p className="text-xs text-muted-foreground">
                Page {page + 1} of {totalPages} · {total} events
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="gap-1"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
