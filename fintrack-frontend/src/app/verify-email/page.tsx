'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Wallet, CheckCircle, XCircle, Mail } from 'lucide-react';
import { api } from '@/lib/api';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const { user, updateUser } = useAuth();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'no-token'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (!token) { setStatus('no-token'); return; }
    api.auth.verifyEmail(token)
      .then(() => {
        setStatus('success');
        // Update local user state
        if (user) updateUser({ ...user, emailVerified: true });
      })
      .catch(err => {
        setErrorMessage(err.message);
        setStatus('error');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResending(true);
    try {
      await api.auth.resendVerification(resendEmail || user?.email || '');
      setResendSuccess(true);
    } catch {
      // Silently handle - don't reveal email existence
      setResendSuccess(true);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-950 dark:to-gray-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold">FinTrack</span>
          </Link>
        </div>

        <div className="bg-card border rounded-2xl p-8 shadow-sm text-center">
          {status === 'verifying' && (
            <div className="py-6">
              <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Verifying your email...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-emerald-600" />
              </div>
              <h1 className="text-2xl font-bold">Email verified!</h1>
              <p className="text-muted-foreground">
                Your email has been verified successfully. Your account is now fully active.
              </p>
              <Link href="/dashboard">
                <Button className="w-full mt-2">Go to Dashboard</Button>
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
              <h1 className="text-2xl font-bold">Verification failed</h1>
              <p className="text-muted-foreground text-sm">{errorMessage}</p>

              {!resendSuccess ? (
                <form onSubmit={handleResend} className="space-y-3 mt-4 text-left">
                  <p className="text-sm font-medium text-center">Resend verification email</p>
                  {!user && (
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={resendEmail}
                      onChange={e => setResendEmail(e.target.value)}
                      required
                    />
                  )}
                  <Button type="submit" className="w-full" disabled={resending}>
                    {resending ? 'Sending...' : 'Resend verification email'}
                  </Button>
                </form>
              ) : (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-4 text-sm text-emerald-700 dark:text-emerald-400">
                  Verification email sent. Please check your inbox.
                </div>
              )}

              <Link href="/dashboard" className="block">
                <Button variant="outline" className="w-full">Back to Dashboard</Button>
              </Link>
            </div>
          )}

          {status === 'no-token' && (
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Mail className="w-8 h-8 text-muted-foreground" />
              </div>
              <h1 className="text-2xl font-bold">Email Verification</h1>
              <p className="text-muted-foreground text-sm">
                {user && !user.emailVerified
                  ? "Your email isn't verified yet. Check your inbox or request a new link."
                  : 'Please use the link from your verification email.'}
              </p>
              {user && !user.emailVerified && (
                !resendSuccess ? (
                  <form onSubmit={handleResend}>
                    <Button type="submit" className="w-full" disabled={resending}>
                      {resending ? 'Sending...' : 'Resend verification email'}
                    </Button>
                  </form>
                ) : (
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-4 text-sm text-emerald-700 dark:text-emerald-400">
                    Check your inbox for the verification link.
                  </div>
                )
              )}
              <Link href="/dashboard"><Button variant="outline" className="w-full">Dashboard</Button></Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthProvider>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <VerifyEmailContent />
      </Suspense>
    </AuthProvider>
  );
}
