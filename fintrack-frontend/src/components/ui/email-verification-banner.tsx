'use client';
import { useState } from 'react';
import { AlertCircle, X, Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { toast } from '@/components/ui/toaster';

export function EmailVerificationBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [resending, setResending] = useState(false);

  if (!user || user.emailVerified || dismissed) return null;

  const handleResend = async () => {
    setResending(true);
    try {
      await api.auth.resendVerification(user.email);
      toast({ title: 'Verification email sent', description: 'Check your inbox.' });
    } catch (err: unknown) {
      toast({ title: 'Failed to send', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-200 flex-1 min-w-0">
          <Mail className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex flex-wrap items-center gap-x-1">
            <span>Please verify your email address to secure your account.</span>
            <button
              onClick={handleResend}
              disabled={resending}
              className="font-semibold underline underline-offset-2 hover:no-underline disabled:opacity-50 whitespace-nowrap"
            >
              {resending ? 'Sending...' : 'Resend email'}
            </button>
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-600 dark:text-amber-400 hover:text-amber-800 flex-shrink-0 mt-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}