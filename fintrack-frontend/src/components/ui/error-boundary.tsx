'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <InlineError
          error={this.state.error}
          onReset={() => this.setState({ hasError: false, error: null })}
        />
      );
    }
    return this.props.children;
  }
}

function InlineError({ error, onReset }: { error: Error | null; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 relative">
        <AlertTriangle className="w-10 h-10 text-red-500" strokeWidth={1.5} />
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-400/50" />
      </div>
      <h3 className="text-lg font-semibold mb-2">Something went wrong</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-1">
        An unexpected error occurred while rendering this section.
      </p>
      {error?.message && (
        <code className="text-xs text-muted-foreground/70 bg-muted px-3 py-1.5 rounded-lg mt-2 max-w-sm truncate block">
          {error.message}
        </code>
      )}
      <div className="flex gap-3 mt-6">
        <Button variant="outline" onClick={onReset} className="gap-2">
          <RefreshCw className="w-4 h-4" /> Try again
        </Button>
        <Button variant="ghost" onClick={() => window.location.href = '/dashboard'} className="gap-2">
          <Home className="w-4 h-4" /> Dashboard
        </Button>
      </div>
    </div>
  );
}

// Inline error display for API failures within components
interface ApiErrorProps {
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ApiErrorMessage({ message, onRetry, className }: ApiErrorProps) {
  return (
    <div className={`rounded-xl bg-red-500/8 border border-red-500/20 p-4 flex items-start gap-3 ${className ?? ''}`}>
      <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-red-600 dark:text-red-400">
          {message || 'Something went wrong. Please try again.'}
        </p>
      </div>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} className="flex-shrink-0 h-7 text-xs gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-500/10">
          <RefreshCw className="w-3 h-3" /> Retry
        </Button>
      )}
    </div>
  );
}

// Form field validation error
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-red-500 flex items-center gap-1.5 mt-1">
      <AlertTriangle className="w-3 h-3 flex-shrink-0" />
      {message}
    </p>
  );
}
