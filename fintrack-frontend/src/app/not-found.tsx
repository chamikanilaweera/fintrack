import Link from 'next/link';
import { Home, ArrowLeft, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center">
        {/* Animated 404 */}
        <div className="relative mb-8 select-none">
          <span className="text-[120px] sm:text-[160px] font-black text-muted/20 leading-none block">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/20 flex items-center justify-center shadow-xl shadow-emerald-500/10">
              <Search className="w-9 h-9 sm:w-11 sm:h-11 text-emerald-500" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold mb-3">Page not found</h1>
        <p className="text-muted-foreground mb-2 leading-relaxed">
          Looks like this page doesn&apos;t exist or has been moved.
        </p>
        <p className="text-sm text-muted-foreground/70 mb-8">
          Check the URL or navigate back to a known page.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium transition-colors shadow-sm shadow-emerald-500/30"
          >
            <Home className="w-4 h-4" />
            Go to Dashboard
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border bg-card hover:bg-muted/50 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>

        {/* Helpful links */}
        <div className="mt-10 pt-6 border-t">
          <p className="text-xs text-muted-foreground mb-3">Try one of these pages:</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              { label: 'Dashboard', href: '/dashboard' },
              { label: 'Income', href: '/income' },
              { label: 'Expenses', href: '/expenses' },
              { label: 'Budgets', href: '/budgets' },
              { label: 'Savings', href: '/savings' },
              { label: 'Reports', href: '/reports' },
            ].map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
