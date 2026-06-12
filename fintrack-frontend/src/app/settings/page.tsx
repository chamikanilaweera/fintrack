'use client';
import { useEffect, useState } from 'react';
import { Sun, Moon, Monitor, Globe } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/components/layout/ThemeProvider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { CURRENCIES, CurrencyCode } from '@/lib/currency';

export default function SettingsPage() {
  const { user, login, token } = useAuth();
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  useEffect(() => {
    api.profile.get().then(u => {
      setProfile({ name: u.name, email: u.email });
      if (u.currency) {
        setCurrency(u.currency as CurrencyCode);
        localStorage.setItem('fintrack_currency', u.currency);
      }
    });
    const stored = localStorage.getItem('fintrack_currency') as CurrencyCode;
    if (stored) setCurrency(stored);
  }, []);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const updated = await api.profile.update({ name: profile.name, email: profile.email, currency });
      if (token && user) login(token, { ...user, name: updated.name, email: updated.email });
      localStorage.setItem('fintrack_currency', currency);
      window.dispatchEvent(new Event('currency-changed'));
      toast({ title: 'Profile updated successfully' });
    } catch (e: unknown) {
      toast({ title: 'Error', description: (e as Error).message, variant: 'destructive' });
    } finally { setSavingProfile(false); }
  };

  const handleChangePassword = async () => {
    if (pwForm.newPassword !== pwForm.confirm) {
      toast({ title: 'Passwords do not match', variant: 'destructive' }); return;
    }
    if (pwForm.newPassword.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' }); return;
    }
    setSavingPw(true);
    try {
      await api.profile.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast({ title: 'Password changed successfully' });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e: unknown) {
      toast({ title: 'Error', description: (e as Error).message, variant: 'destructive' });
    } finally { setSavingPw(false); }
  };

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ] as const;

  const selectedCurrency = CURRENCIES.find(c => c.code === currency);

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account preferences</p>
      </div>

      {/* Profile */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Update your personal information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
          </div>
          <Button onClick={handleSaveProfile} disabled={savingProfile} className="bg-emerald-500 hover:bg-emerald-600 text-white">
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>

      {/* Currency */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-500" />Currency Preference
          </CardTitle>
          <CardDescription>Choose the currency to display all monetary values</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Display Currency</label>
            <Select value={currency} onValueChange={v => setCurrency(v as CurrencyCode)}>
              <SelectTrigger className="w-64">
                <SelectValue>
                  {selectedCurrency
                    ? `${selectedCurrency.symbol}  ${selectedCurrency.code} — ${selectedCurrency.label}`
                    : currency}
                </SelectValue>
              </SelectTrigger>
              <SelectContent
                position="popper"
                sideOffset={8}
                align="start"
                className="w-64 bg-popover border border-border shadow-2xl backdrop-blur-none"
                style={{ zIndex: 9999, opacity: 1, backgroundColor: 'hsl(var(--popover))' }}
              >
                {CURRENCIES.map(c => (
                  <SelectItem key={c.code} value={c.code}>
                    <span className="font-mono mr-2 text-muted-foreground">{c.symbol}</span>
                    {c.code} — {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Displayed across the entire app. Exchange rates are not applied — amounts remain as-entered.
            </p>
          </div>
          <Button onClick={handleSaveProfile} disabled={savingProfile} className="bg-emerald-500 hover:bg-emerald-600 text-white">
            {savingProfile ? 'Saving...' : 'Save Currency'}
          </Button>
        </CardContent>
      </Card>

      {/* Theme */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose your preferred theme</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={cn(
                  'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
                  theme === value
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                    : 'border-border hover:border-muted-foreground/30'
                )}
              >
                <Icon className={cn('w-5 h-5', theme === value ? 'text-emerald-500' : 'text-muted-foreground')} />
                <span className={cn('text-sm font-medium', theme === value ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
                  {label}
                </span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Update your account password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="currentPw">Current Password</Label>
            <Input id="currentPw" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newPw">New Password</Label>
            <Input id="newPw" type="password" value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPw">Confirm New Password</Label>
            <Input id="confirmPw" type="password" value={pwForm.confirm} onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))} />
          </div>
          <Button onClick={handleChangePassword} disabled={savingPw} variant="outline">
            {savingPw ? 'Changing...' : 'Change Password'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}