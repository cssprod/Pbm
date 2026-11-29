import type { EpisodeRecord, LedgerRecord, LedgerStatus } from '../types/studio';

export const LEDGER_CATEGORIES = [
  'ai_image',
  'ai_video',
  'ai_voice',
  'ai_music',
  'ai_text',
  'subscription',
  'voice_talent',
  'music_license',
  'sfx_license',
  'font_license',
  'reviewer_fee',
  'contractor',
  'software',
  'legal',
  'ads_promo',
  'other_expense',
  'grant',
  'sponsorship',
  'partner_fee',
  'ad_revenue',
  'printables',
  'merch_sales',
  'licensing',
] as const;

export const INCOME_CATEGORIES = new Set<string>([
  'grant',
  'sponsorship',
  'partner_fee',
  'ad_revenue',
  'printables',
  'merch_sales',
  'licensing',
  'other_income',
]);

export function formatUsdFromCents(cents: number, showPlus = false): string {
  const abs = Math.abs(cents) / 100;
  const formatted = abs.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (cents < 0) return `-${formatted}`;
  if (cents > 0 && showPlus) return `+${formatted}`;
  return formatted;
}

export interface LedgerSummary {
  totalExpenseCents: number; // positive magnitude of outflows
  totalIncomeCents: number; // positive magnitude of inflows
  netCents: number;
  byCategory: Array<{ category: string; netCents: number; expenseCents: number; incomeCents: number; count: number }>;
  byStatus: Record<LedgerStatus, { netCents: number; count: number }>;
  byEpisode: Array<{ episode_code: string; spendCents: number; budgetCents: number; entryCount: number }>;
  totalSeasonBudgetCents: number;
}

export function summarizeLedger(
  entries: LedgerRecord[],
  episodes: EpisodeRecord[] = [],
): LedgerSummary {
  let totalExpenseCents = 0;
  let totalIncomeCents = 0;

  const categoryMap = new Map<
    string,
    { netCents: number; expenseCents: number; incomeCents: number; count: number }
  >();
  const statusTotals: Record<LedgerStatus, { netCents: number; count: number }> = {
    planned: { netCents: 0, count: 0 },
    approved: { netCents: 0, count: 0 },
    paid: { netCents: 0, count: 0 },
    reimbursed: { netCents: 0, count: 0 },
  };
  const episodeSpendMap = new Map<string, { spendCents: number; entryCount: number }>();

  for (const row of entries) {
    const amt = Math.round(row.amount_cents);
    if (amt < 0) {
      totalExpenseCents += Math.abs(amt);
    } else if (amt > 0) {
      totalIncomeCents += amt;
    }

    const cat = categoryMap.get(row.category) ?? {
      netCents: 0,
      expenseCents: 0,
      incomeCents: 0,
      count: 0,
    };
    cat.netCents += amt;
    if (amt < 0) cat.expenseCents += Math.abs(amt);
    if (amt > 0) cat.incomeCents += amt;
    cat.count += 1;
    categoryMap.set(row.category, cat);

    const st: LedgerStatus =
      row.status === 'approved' || row.status === 'paid' || row.status === 'reimbursed'
        ? row.status
        : 'planned';
    statusTotals[st].netCents += amt;
    statusTotals[st].count += 1;

    const epCode = row.episode_code || 'ALL';
    const epAgg = episodeSpendMap.get(epCode) ?? { spendCents: 0, entryCount: 0 };
    if (amt < 0) {
      epAgg.spendCents += Math.abs(amt);
    }
    epAgg.entryCount += 1;
    episodeSpendMap.set(epCode, epAgg);
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, vals]) => ({ category, ...vals }))
    .sort((a, b) => Math.abs(b.netCents) - Math.abs(a.netCents));

  const budgetMap = new Map(episodes.map((e) => [e.code, e.budget_cents]));
  const allEpCodes = new Set<string>([
    ...episodes.map((e) => e.code),
    ...Array.from(episodeSpendMap.keys()),
  ]);

  const byEpisode = Array.from(allEpCodes)
    .map((episode_code) => ({
      episode_code,
      spendCents: episodeSpendMap.get(episode_code)?.spendCents ?? 0,
      budgetCents: budgetMap.get(episode_code) ?? 0,
      entryCount: episodeSpendMap.get(episode_code)?.entryCount ?? 0,
    }))
    .filter((row) => row.spendCents > 0 || row.entryCount > 0 || row.episode_code === 'EP001')
    .sort((a, b) => a.episode_code.localeCompare(b.episode_code));

  const totalSeasonBudgetCents = episodes.reduce((sum, ep) => sum + (ep.budget_cents || 0), 0);

  return {
    totalExpenseCents,
    totalIncomeCents,
    netCents: totalIncomeCents - totalExpenseCents,
    byCategory,
    byStatus: statusTotals,
    byEpisode,
    totalSeasonBudgetCents,
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Exports ledger records in RFC 4180 CSV format compatible with `finance/ledger.csv`.
 */
export function exportLedgerCsv(entries: LedgerRecord[]): string {
  const header = [
    'entry_date',
    'type',
    'episode_code',
    'category',
    'vendor',
    'description',
    'amount_usd',
    'amount_cents',
    'status',
  ].join(',');

  const sorted = [...entries].sort((a, b) => a.entry_date.localeCompare(b.entry_date));

  const rows = sorted.map((row) => {
    const type = row.amount_cents >= 0 ? 'income' : 'expense';
    const amountUsd = (row.amount_cents / 100).toFixed(2);
    return [
      row.entry_date,
      type,
      row.episode_code,
      row.category,
      row.vendor,
      row.description,
      amountUsd,
      String(row.amount_cents),
      row.status,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows].join('\n') + '\n';
}
