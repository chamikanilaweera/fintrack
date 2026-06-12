'use client';
import { useEffect, useState } from 'react';
import { formatCurrency } from './utils';

export function useCurrency() {
  const [currency, setCurrency] = useState('USD');

  useEffect(() => {
    const stored = localStorage.getItem('fintrack_currency');
    if (stored) setCurrency(stored);

    const handler = () => {
      const updated = localStorage.getItem('fintrack_currency');
      if (updated) setCurrency(updated);
    };
    window.addEventListener('currency-changed', handler);
    return () => window.removeEventListener('currency-changed', handler);
  }, []);

  const fmt = (amount: number) => formatCurrency(amount, currency);

  return { currency, fmt };
}
