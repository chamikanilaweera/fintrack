'use client';
import { useState } from 'react';
import { Download, FileText, TrendingUp, TrendingDown, Wallet, BarChart2, FileBarChart, Loader2 } from 'lucide-react';
import { api, ReportData } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCurrency } from '@/lib/useCurrency';
import { EmptyState } from '@/components/ui/empty-state';
import { ApiErrorMessage } from '@/components/ui/error-boundary';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - i);

export default function ReportsPage() {
  const [reportType, setReportType] = useState<'monthly' | 'yearly'>('monthly');
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(new Date().getMonth());
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const { fmt, currency } = useCurrency();

  const handleGenerate = async () => {
    setLoading(true);
    setLoadError(null);
    setReportData(null);
    try {
      const data = await api.analytics.report({ type: reportType, year, month: reportType === 'monthly' ? month : undefined });
      setReportData(data);
    } catch (e: unknown) {
      setLoadError((e as Error).message || 'Failed to generate report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportData) return;
    setDownloading(true);
    const periodLabel = reportType === 'monthly' ? `${MONTHS[month]} ${year}` : `Year ${year}`;
    const { totalIncome, totalExpenses, netSavings, topCategories, incomeList, expenseList } = reportData;
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>FinTrack Report - ${periodLabel}</title><style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:'Segoe UI',Arial,sans-serif;color:#1a1a1a;background:#fff;padding:40px;}.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;padding-bottom:20px;border-bottom:2px solid #10b981;}.logo{font-size:24px;font-weight:800;color:#10b981;}.summary-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px;}.stat-card{border-radius:12px;padding:20px;}.stat-card.income{background:#ecfdf5;border:1px solid #a7f3d0;}.stat-card.expenses{background:#fef2f2;border:1px solid #fecaca;}.stat-card.savings{background:#eff6ff;border:1px solid #bfdbfe;}.stat-label{font-size:12px;color:#6b7280;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.05em;}.stat-value{font-size:22px;font-weight:700;}.stat-card.income .stat-value{color:#059669;}.stat-card.expenses .stat-value{color:#dc2626;}.stat-card.savings .stat-value{color:${netSavings >= 0 ? '#2563eb' : '#dc2626'};}table{width:100%;border-collapse:collapse;font-size:13px;}th{background:#f9fafb;text-align:left;padding:10px 12px;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;}td{padding:9px 12px;border-bottom:1px solid #f3f4f6;color:#374151;}h2{font-size:18px;font-weight:700;color:#111827;margin-bottom:16px;}h3{font-size:14px;font-weight:600;color:#374151;margin-bottom:10px;margin-top:24px;}.cat-bar-container{width:100%;background:#f3f4f6;border-radius:99px;height:8px;margin-top:4px;}.cat-bar{height:8px;border-radius:99px;background:#10b981;}.cat-row{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #f3f4f6;}.footer{margin-top:40px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;display:flex;justify-content:space-between;}</style></head><body><div class="header"><div><div class="logo">💰 FinTrack</div><div style="color:#6b7280;font-size:13px;margin-top:4px;">${reportType === 'monthly' ? 'Monthly' : 'Annual'} Financial Report</div></div><div style="text-align:right;"><div style="font-size:16px;font-weight:700;color:#111827;">${periodLabel}</div><div style="color:#6b7280;font-size:13px;">Generated: ${new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div><div style="color:#6b7280;font-size:13px;">Currency: ${currency}</div></div></div><h2>Financial Summary</h2><div class="summary-grid"><div class="stat-card income"><div class="stat-label">Total Income</div><div class="stat-value">${fmt(totalIncome)}</div></div><div class="stat-card expenses"><div class="stat-label">Total Expenses</div><div class="stat-value">${fmt(totalExpenses)}</div></div><div class="stat-card savings"><div class="stat-label">Net Savings</div><div class="stat-value">${fmt(netSavings)}</div></div></div><div><h3>Top Spending Categories</h3>${topCategories.map(c => `<div class="cat-row"><div><div style="font-weight:600;font-size:13px;">${c.name}</div><div class="cat-bar-container"><div class="cat-bar" style="width:${c.percentage}%"></div></div></div><div style="text-align:right;"><div style="font-weight:700;">${fmt(c.total)}</div><div style="font-size:11px;color:#6b7280;">${c.percentage}% of expenses</div></div></div>`).join('')}</div><div style="margin-top:24px;"><h3>Income Transactions (${incomeList.length})</h3><table><tr><th>Date</th><th>Source</th><th>Description</th><th style="text-align:right;">Amount</th></tr>${incomeList.slice(0,20).map(i => `<tr><td>${new Date(i.date).toLocaleDateString()}</td><td>${i.source}</td><td>${i.description||'—'}</td><td style="text-align:right;color:#059669;font-weight:600;">${fmt(i.amount)}</td></tr>`).join('')}${incomeList.length>20?`<tr><td colspan="4" style="color:#6b7280;font-style:italic;">...and ${incomeList.length-20} more</td></tr>`:''}</table></div><div style="margin-top:24px;"><h3>Expense Transactions (${expenseList.length})</h3><table><tr><th>Date</th><th>Title</th><th>Category</th><th style="text-align:right;">Amount</th></tr>${expenseList.slice(0,20).map(e => `<tr><td>${new Date(e.date).toLocaleDateString()}</td><td>${(e as any).title}</td><td>${(e as any).category?.name||'—'}</td><td style="text-align:right;color:#dc2626;font-weight:600;">${fmt(e.amount)}</td></tr>`).join('')}${expenseList.length>20?`<tr><td colspan="4" style="color:#6b7280;font-style:italic;">...and ${expenseList.length-20} more</td></tr>`:''}</table></div><div class="footer"><span>FinTrack — Personal Finance Manager</span><span>Confidential — For personal use only</span></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    iframe.src = url;
    iframe.onload = () => {
      iframe.contentWindow?.print();
      setTimeout(() => { document.body.removeChild(iframe); URL.revokeObjectURL(url); setDownloading(false); }, 2000);
    };
  };

  const periodLabel = reportType === 'monthly' ? `${MONTHS[month]} ${year}` : `Year ${year}`;
  const hasNoData = reportData && reportData.totalIncome === 0 && reportData.totalExpenses === 0;

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pt-14 md:pt-0">
      <div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">Generate and download financial reports</p>
      </div>

      {/* Config */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3"><CardTitle className="text-base">Configure Report</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Report Type</label>
              <Select value={reportType} onValueChange={(v: 'monthly' | 'yearly') => { setReportType(v); setReportData(null); setLoadError(null); }}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Year</label>
              <Select value={String(year)} onValueChange={v => { setYear(Number(v)); setReportData(null); setLoadError(null); }}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>{YEARS.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {reportType === 'monthly' && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Month</label>
                <Select value={String(month)} onValueChange={v => { setMonth(Number(v)); setReportData(null); setLoadError(null); }}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i)}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <Button onClick={handleGenerate} disabled={loading} className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Generating...</> : 'Generate Report'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error */}
      {loadError && <ApiErrorMessage message={loadError} onRetry={handleGenerate} />}

      {/* Empty period */}
      {reportData && hasNoData && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={FileBarChart}
              title={`No data for ${periodLabel}`}
              description="There are no income or expense records for this period. Try selecting a different month or year."
              actions={[{ label: 'Change Period', onClick: () => setReportData(null), variant: 'outline' }]}
            />
          </CardContent>
        </Card>
      )}

      {/* Report preview */}
      {reportData && !hasNoData && (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">{reportType === 'monthly' ? 'Monthly' : 'Annual'} Report — {periodLabel}</h2>
              <p className="text-muted-foreground text-sm">Generated on {new Date().toLocaleDateString()}</p>
            </div>
            <Button onClick={handleDownloadPDF} disabled={downloading} variant="outline" className="gap-2 flex-shrink-0">
              {downloading ? <><Loader2 className="w-4 h-4 animate-spin" />Preparing...</> : <><Download className="w-4 h-4" />Download PDF</>}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-sm text-muted-foreground">Total Income</p>
                </div>
                <p className="text-2xl font-bold text-emerald-600">{fmt(reportData.totalIncome)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
                    <TrendingDown className="w-4 h-4 text-red-600" />
                  </div>
                  <p className="text-sm text-muted-foreground">Total Expenses</p>
                </div>
                <p className="text-2xl font-bold text-red-600">{fmt(reportData.totalExpenses)}</p>
              </CardContent>
            </Card>
            <Card className={`border-0 shadow-sm bg-gradient-to-br ${reportData.netSavings >= 0 ? 'from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30' : 'from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30'}`}>
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${reportData.netSavings >= 0 ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-orange-100 dark:bg-orange-900/50'}`}>
                    <Wallet className={`w-4 h-4 ${reportData.netSavings >= 0 ? 'text-blue-600' : 'text-orange-600'}`} />
                  </div>
                  <p className="text-sm text-muted-foreground">Net Savings</p>
                </div>
                <p className={`text-2xl font-bold ${reportData.netSavings >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>{fmt(reportData.netSavings)}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><BarChart2 className="w-4 h-4 text-emerald-500" />Top Spending Categories</CardTitle></CardHeader>
            <CardContent>
              {reportData.topCategories.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No expense categories for this period.</p>
              ) : (
                <div className="space-y-4">
                  {reportData.topCategories.map((c, i) => (
                    <div key={c.name}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-medium">{c.name}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold">{fmt(c.total)}</span>
                          <span className="text-xs text-muted-foreground ml-2">({c.percentage}%)</span>
                        </div>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-emerald-500 transition-all" style={{ width: `${c.percentage}%`, opacity: 1 - i * 0.12 }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm text-muted-foreground">
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-1"><FileText className="w-4 h-4" /><span className="font-medium text-foreground">Income Transactions</span></div>
                <p>{reportData.incomeList.length} record{reportData.incomeList.length !== 1 ? 's' : ''}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center gap-2 mb-1"><FileText className="w-4 h-4" /><span className="font-medium text-foreground">Expense Transactions</span></div>
                <p>{reportData.expenseList.length} record{reportData.expenseList.length !== 1 ? 's' : ''}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Pre-generate state */}
      {!reportData && !loadError && !loading && (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <EmptyState
              icon={FileBarChart}
              title="Ready to generate your report"
              description="Select a report type and period above, then click Generate Report to preview your financial summary."
              hint="You can download the generated report as a PDF for record-keeping or sharing."
              size="lg"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
