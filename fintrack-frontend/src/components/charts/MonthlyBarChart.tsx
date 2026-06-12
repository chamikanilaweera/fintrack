'use client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Income, Expense } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

export function MonthlyBarChart({ incomes, expenses }: { incomes: Income[]; expenses: Expense[] }) {
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), 5 - i);
    const start = startOfMonth(date);
    const end = endOfMonth(date);
    const label = format(date, 'MMM');

    const inc = incomes
      .filter(i => { const d = new Date(i.date); return d >= start && d <= end; })
      .reduce((s, i) => s + i.amount, 0);

    const exp = expenses
      .filter(e => { const d = new Date(e.date); return d >= start && d <= end; })
      .reduce((s, e) => s + e.amount, 0);

    return { month: label, Income: inc, Expenses: exp };
  });

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={months} barGap={4}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
        <Tooltip formatter={(v: number) => formatCurrency(v)} />
        <Legend iconType="circle" iconSize={8} />
        <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
