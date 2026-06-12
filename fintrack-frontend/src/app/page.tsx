'use client';
import Link from 'next/link';
import { Wallet, TrendingUp, TrendingDown, PieChart, BarChart3, Shield, Zap, Check, ArrowRight, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/layout/ThemeProvider';

const features = [
  { icon: TrendingUp, title: 'Income Tracking', desc: 'Log every income source with details like date, amount, and notes. Never lose track of what you earn.' },
  { icon: TrendingDown, title: 'Expense Management', desc: 'Categorize your spending across 8 categories. Understand where your money actually goes.' },
  { icon: PieChart, title: 'Visual Insights', desc: 'Beautiful pie charts break down your expenses by category so patterns become obvious at a glance.' },
  { icon: BarChart3, title: 'Monthly Trends', desc: 'Bar charts compare your income vs expenses month over month, helping you spot trends early.' },
  { icon: Shield, title: 'Secure & Private', desc: 'JWT authentication with bcrypt password hashing. Your financial data stays yours, always.' },
  { icon: Zap, title: 'Fast & Responsive', desc: 'Built with Next.js 15 and optimized for speed. Works beautifully on desktop and mobile.' },
];

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    desc: 'Perfect for personal use',
    features: ['Unlimited transactions', 'Income & expense tracking', 'Visual charts & insights', 'Dark & light mode', 'Secure authentication'],
    cta: 'Get Started',
    href: '/register',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$9',
    period: 'per month',
    desc: 'For power users',
    features: ['Everything in Free', 'Export to CSV / PDF', 'Budget goals & alerts', 'Multiple currencies', 'Priority support'],
    cta: 'Coming Soon',
    href: '#',
    highlight: true,
  },
];

function Navbar() {
  const { theme, setTheme } = useTheme();
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
            <Wallet className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold">FinTrack</span>
        </Link>
        <div className="hidden md:flex items-center gap-8">
          <Link href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</Link>
          <Link href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</Link>
          <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <Link href="/register">
            <Button size="sm" className="gap-1.5">Get Started <ArrowRight className="w-3.5 h-3.5" /></Button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-emerald-200 dark:border-emerald-800">
            <Zap className="w-3.5 h-3.5" />
            Personal Finance Made Simple
          </div>
          <h1 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight mb-6">
            Know where your{' '}
            <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
              money goes
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            FinTrack is a clean, fast personal finance tracker. Log income, track expenses, and understand your spending with beautiful visual insights.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="gap-2 text-base px-8">
                Start for free <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-base px-8">Sign In</Button>
            </Link>
          </div>
          <p className="text-xs text-muted-foreground mt-4">No credit card required · Free forever</p>
        </div>

        {/* Dashboard Preview */}
        <div className="max-w-5xl mx-auto mt-20">
          <div className="rounded-2xl border bg-card shadow-2xl shadow-emerald-500/5 overflow-hidden">
            {/* Fake browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b bg-muted/50">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <div className="flex-1 mx-4 bg-background rounded-md px-3 py-1 text-xs text-muted-foreground border">
                fintrack.app/dashboard
              </div>
            </div>
            {/* Mock dashboard */}
            <div className="flex h-72">
              {/* Sidebar preview */}
              <div className="w-48 border-r bg-card p-4 hidden sm:block">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-6 h-6 rounded-md bg-emerald-500" />
                  <span className="text-xs font-bold">FinTrack</span>
                </div>
                {['Dashboard', 'Income', 'Expenses', 'Profile'].map((item, i) => (
                  <div key={item} className={`flex items-center gap-2 px-2 py-2 rounded-lg mb-1 text-xs ${i === 0 ? 'bg-emerald-500/10 text-emerald-600 font-medium' : 'text-muted-foreground'}`}>
                    <div className={`w-3 h-3 rounded-sm ${i === 0 ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`} />
                    {item}
                  </div>
                ))}
              </div>
              {/* Content preview */}
              <div className="flex-1 p-5 grid grid-cols-3 gap-3 content-start">
                {[
                  { label: 'Balance', val: '$4,280', color: 'from-emerald-500 to-teal-600 text-white' },
                  { label: 'Income', val: '$6,500', color: 'bg-card border' },
                  { label: 'Expenses', val: '$2,220', color: 'bg-card border' },
                ].map(s => (
                  <div key={s.label} className={`rounded-xl p-4 ${s.color.includes('from') ? `bg-gradient-to-br ${s.color}` : s.color}`}>
                    <p className={`text-xs mb-1 ${s.color.includes('from') ? 'text-emerald-100' : 'text-muted-foreground'}`}>{s.label}</p>
                    <p className="text-lg font-bold">{s.val}</p>
                  </div>
                ))}
                <div className="col-span-2 rounded-xl border bg-card p-3">
                  <p className="text-xs font-medium mb-2">Monthly Overview</p>
                  <div className="flex items-end gap-2 h-16">
                    {[40, 65, 50, 80, 55, 90].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col gap-1 items-center">
                        <div className="w-full bg-emerald-500/20 rounded-sm" style={{ height: `${h * 0.5}%` }} />
                        <div className="w-full bg-red-400/20 rounded-sm" style={{ height: `${(100 - h) * 0.4}%` }} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border bg-card p-3 flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full border-8 border-emerald-500/20 border-t-emerald-500 border-r-blue-500/50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Everything you need</h2>
            <p className="text-muted-foreground text-lg">A focused set of tools to get your finances under control</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-card rounded-2xl border p-6 hover:shadow-md transition-shadow">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Simple pricing</h2>
            <p className="text-muted-foreground text-lg">Start free. Upgrade when you need more.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            {plans.map(plan => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-8 relative ${plan.highlight ? 'border-emerald-500 shadow-lg shadow-emerald-500/10 bg-gradient-to-b from-emerald-50/50 to-card dark:from-emerald-900/10' : 'bg-card'}`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-emerald-500 text-white text-xs font-semibold px-3 py-1 rounded-full">Coming Soon</span>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="font-bold text-xl mb-1">{plan.name}</h3>
                  <p className="text-muted-foreground text-sm mb-4">{plan.desc}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground text-sm">/{plan.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2.5 text-sm">
                      <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.href}>
                  <Button className="w-full" variant={plan.highlight ? 'outline' : 'default'} disabled={plan.highlight}>
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-gradient-to-br from-emerald-500 to-teal-600">
        <div className="max-w-3xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-4">Ready to take control?</h2>
          <p className="text-emerald-100 text-lg mb-8">Join thousands of people who track their finances with FinTrack. It&apos;s free to start.</p>
          <Link href="/register">
            <Button size="lg" variant="secondary" className="gap-2 text-base px-10 font-semibold">
              Start tracking now <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold">FinTrack</span>
          </div>
          <p className="text-muted-foreground text-sm">© {new Date().getFullYear()} FinTrack. Built with Next.js, Express & PostgreSQL.</p>
          <div className="flex gap-6">
            <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">Sign In</Link>
            <Link href="/register" className="text-sm text-muted-foreground hover:text-foreground">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
