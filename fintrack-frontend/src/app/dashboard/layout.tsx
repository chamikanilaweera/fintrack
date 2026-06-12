'use client';
import { Sidebar } from '@/components/layout/Sidebar';
import { EmailVerificationBanner } from '@/components/ui/email-verification-banner';
import { AuthProvider } from '@/lib/auth';

function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="md:pl-64 min-h-screen flex flex-col">
        <EmailVerificationBanner />
        <main className="flex-1">
          <div className="p-4 md:p-8 max-w-7xl mx-auto pt-16 md:pt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardLayout>{children}</DashboardLayout>
    </AuthProvider>
  );
}