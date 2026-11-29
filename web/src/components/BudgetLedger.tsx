import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { EpisodeRecord, LedgerRecord, LedgerStatus } from '../types/studio';
import {
  INCOME_CATEGORIES,
  LEDGER_CATEGORIES,
  exportLedgerCsv,
  formatUsdFromCents,
  summarizeLedger,
} from '../lib/ledger';

interface BudgetLedgerProps {
  ledger: LedgerRecord[];
  episodes: EpisodeRecord[];
  onAddEntry: (entry: LedgerRecord) => Promise<void>;
  onUpdateStatus: (entry: LedgerRecord, status: LedgerStatus) => Promise<void>;
  onDeleteEntry: (entry: LedgerRecord, index: number) => Promise<void>;
}

const STATUS_BADGE: Record<LedgerStatus, string> = {
  planned: 'border-slate-600/60 bg-slate-800/70 text-slate-300',
  approved: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
  paid: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
  reimbursed: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
};

export function BudgetLedger({
  ledger,
  episodes,
  onAddEntry,
  onUpdateStatus,
  onDeleteEntry,
}: BudgetLedgerProps) {
  const [filterEpisode, setFilterEpisode] = useState<string>('ALL_FILTER');
  const [filterStatus, setFilterStatus] = useState<'all' | LedgerStatus>('all');
  const [isAdding, setIsAdding] = useState(false);

  // Form state
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [episodeCode, setEpisodeCode] = useState('EP001');
  const [category, setCategory] = useState<string>('ai_video');
  const [vendor, setVendor] = useState('');
  const [description, setDescription] = useState('');
  const [amountDollars, setAmountDollars] = useState('');
  const [direction, setDirection] = useState<'expense' | 'income'>('expense');
  const [status, setStatus] = useState<LedgerStatus>('planned');

  const summary = useMemo(() => summarizeLedger(ledger, episodes), [ledger, episodes]);

  const filtered = useMemo(() => {
    return ledger.filter((row) => {
      if (filterEpisode !== 'ALL_FILTER' && row.episode_code !== filterEpisode) return false;
      if (filterStatus !== 'all' && row.status !== filterStatus) return false;
      return true;
    });
  }, [ledger, filterEpisode, filterStatus]);

  function handleCategoryChange(nextCat: string) {
    setCategory(nextCat);
    setDirection(INCOME_CATEGORIES.has(nextCat) ? 'income' : 'expense');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number.parseFloat(amountDollars);
    if (!Number.isFinite(numeric) || numeric <= 0 || !vendor.trim() || !description.trim()) {
      return;
    }
    const cents = Math.round(Math.abs(numeric) * 100) * (direction === 'expense' ? -1 : 1);
    setIsAdding(true);
    try {
      await onAddEntry({
        entry_date: entryDate,
        episode_code: episodeCode,
        category,
        vendor: vendor.trim(),
        description: description.trim(),
        amount_cents: cents,
        status,
      });
      setVendor('');
      setDescription('');
      setAmountDollars('');
    } finally {
      setIsAdding(false);
    }
  }

  function handleExportCsv() {
    const csv = exportLedgerCsv(ledger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pbm-production-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="studio-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Production Spend</span>
            <ArrowDownRight className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-50">
            {formatUsdFromCents(summary.totalExpenseCents)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Planned + approved + paid across {ledger.length} rows
          </p>
        </div>

        <div className="studio-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Revenue / Grants</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-300">
            {formatUsdFromCents(summary.totalIncomeCents)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Club kits, grants, sponsors & MFK YPP
          </p>
        </div>

        <div className="studio-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Net Ledger Position</span>
            <Wallet className="h-4 w-4 text-amber-300" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-bold ${
              summary.netCents >= 0 ? 'text-emerald-300' : 'text-amber-200'
            }`}
          >
            {formatUsdFromCents(summary.netCents, true)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Paid: {formatUsdFromCents(Math.abs(summary.byStatus.paid.netCents))} ({summary.byStatus.paid.count})
          </p>
        </div>

        <div className="studio-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Season 1 Target Envelope</span>
            <span className="font-mono text-[10px] text-amber-300">16 EPS</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-100">
            {formatUsdFromCents(summary.totalSeasonBudgetCents)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {Math.round(
              (summary.totalExpenseCents / Math.max(summary.totalSeasonBudgetCents, 1)) * 100,
            )}
            % allocated in ledger (pending D3 lock)
          </p>
        </div>
      </section>

      {/* Breakdown & Add Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Category & Status Breakdown */}
        <section className="studio-surface rounded-2xl p-4 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-100">Spend by Category</h3>
          <p className="text-xs text-slate-400">Aligned with <code className="font-mono">.claude/skills/accounting/</code></p>

          <div className="mt-3 space-y-2.5">
            {summary.byCategory.map((cat) => {
              const share =
                summary.totalExpenseCents > 0
                  ? Math.min(100, Math.round((cat.expenseCents / summary.totalExpenseCents) * 100))
                  : 0;
              return (
                <div key={cat.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-200">{cat.category}</span>
                    <span className="font-mono text-slate-300">
                      {formatUsdFromCents(cat.netCents, true)} ({cat.count})
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className={`h-full rounded-full ${
                        cat.netCents >= 0 ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.max(share, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Log New Entry Form */}
        <section className="studio-surface rounded-2xl p-4 lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-100">Log Budget / Ledger Entry</h3>
          <p className="text-xs text-slate-400">
            Persisted to <code className="font-mono text-slate-300">pbm_ledger</code>. Never spend money without Randy’s approval (CLAUDE.md rule 5).
          </p>

          <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-300">Date</label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300">Episode</label>
              <select
                value={episodeCode}
                onChange={(e) => setEpisodeCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100"
              >
                <option value="ALL">ALL (Shared)</option>
                {episodes.map((ep) => (
                  <option key={ep.code} value={ep.code}>
                    {ep.code} — {ep.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300">Category</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100"
              >
                {LEDGER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300">Vendor *</label>
              <input
                type="text"
                required
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                placeholder="e.g. ITF Reviewer, Composer"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-300">Description *</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. EP001 animatic scratch voices"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300">Type & USD Amount *</label>
              <div className="mt-1 flex gap-1.5">
                <select
                  aria-label="Entry direction"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as 'expense' | 'income')}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-slate-100"
                >
                  <option value="expense">Exp (-)</option>
                  <option value="income">Inc (+)</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountDollars}
                  onChange={(e) => setAmountDollars(e.target.value)}
                  placeholder="150.00"
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-300">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LedgerStatus)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100"
              >
                <option value="planned">planned</option>
                <option value="approved">approved</option>
                <option value="paid">paid</option>
                <option value="reimbursed">reimbursed</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isAdding}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {isAdding ? 'Adding...' : 'Add Entry'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Ledger Table */}
      <section className="studio-surface overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-100">Ledger Entries ({filtered.length})</h3>
            <select
              aria-label="Filter by episode"
              value={filterEpisode}
              onChange={(e) => setFilterEpisode(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              <option value="ALL_FILTER">All Episodes</option>
              <option value="ALL">Shared (ALL)</option>
              {episodes.map((ep) => (
                <option key={ep.code} value={ep.code}>
                  {ep.code}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | LedgerStatus)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="planned">planned</option>
              <option value="approved">approved</option>
              <option value="paid">paid</option>
              <option value="reimbursed">reimbursed</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/12 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/22"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-3 py-2.5">Episode</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Vendor & Description</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.map((row, idx) => (
                <tr key={row.id ?? `${row.entry_date}-${row.vendor}-${idx}`} className="hover:bg-slate-900/50">
                  <td className="px-4 py-2.5 font-mono text-slate-300">{row.entry_date}</td>
                  <td className="px-3 py-2.5 font-mono font-bold text-amber-200">
                    {row.episode_code}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-300">{row.category}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-slate-100">{row.vendor}</div>
                    <div className="text-[11px] text-slate-400">{row.description}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      aria-label={`Status for ${row.description}`}
                      value={row.status}
                      onChange={(e) => onUpdateStatus(row, e.target.value as LedgerStatus)}
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold focus:outline-none ${STATUS_BADGE[row.status]}`}
                    >
                      <option value="planned">planned</option>
                      <option value="approved">approved</option>
                      <option value="paid">paid</option>
                      <option value="reimbursed">reimbursed</option>
                    </select>
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono font-bold ${
                      row.amount_cents >= 0 ? 'text-emerald-300' : 'text-rose-200'
                    }`}
                  >
                    {formatUsdFromCents(row.amount_cents, true)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(row, idx)}
                      aria-label="Delete ledger entry"
                      className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
