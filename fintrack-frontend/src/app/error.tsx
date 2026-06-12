'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('Global error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center">
        {/* Error icon */}
        <div className="relative mb-8 flex justify-center">
          <div className="w-24 h-24 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shadow-xl shadow-red-500/10">
            <AlertTriangle className="w-11 h-11 text-red-500" strokeWidth={1.5} />
          </div>
          <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500/20 animate-ping" />
          <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500/30" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold mb-3">Something went wrong</h1>
        <p className="text-muted-foreground mb-2 leading-relaxed">
          An unexpected error occurred. Don&apos;t worry — your data is safe.
        </p>
        <p className="text-sm text-muted-foreground/70 mb-6">
          Try refreshing the page or returning to the dashboard.
        </p>

        {/* Error detail */}
        {(error?.message || error?.digest) && (
          <div className="mb-6 p-3 rounded-xl bg-muted/60 border text-left">
            <div className="flex items-center gap-2 mb-1.5">
              <Bug className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Error details</span>
            </div>
            {error.message && (
              <code className="text-xs text-muted-foreground/80 block truncate">{error.message}</code>
            )}
            {error.digest && (
              <code className="text-xs text-muted-foreground/50 block mt-1">ID: {error.digest}</code>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors shadow-sm shadow-emerald-500/30"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
          <a
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border bg-card hover:bg-muted/50 text-sm font-medium transition-colors"
          >
            <Home className="w-4 h-4" />
            Go to Dashboard
          </a>
        </div>

        <p className="text-xs text-muted-foreground/50 mt-8">
          If this problem persists, please try clearing your browser cache.
        </p>
      </div>
    </div>
  );
}
