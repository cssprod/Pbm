import { describe, expect, it } from 'vitest';
import {
  exportLedgerCsv,
  formatUsdFromCents,
  summarizeLedger,
} from '../lib/ledger';
import { SEED_EPISODES } from '../data/seed';
import type { LedgerRecord } from '../types/studio';

describe('Budget & Ledger Calculations and CSV Export', () => {
  const sampleEntries: LedgerRecord[] = [
    {
      entry_date: '2026-11-20',
      episode_code: 'EP001',
      category: 'reviewer_fee',
      vendor: 'Master Kim, 6th Dan',
      description: 'ITF review for "The Seed" (SD-01)',
      amount_cents: -20000,
      status: 'paid',
    },
    {
      entry_date: '2026-11-22',
      episode_code: 'EP001',
      category: 'ai_video',
      vendor: 'Hanzo AI',
      description: 'Pilot animatic test renders',
      amount_cents: -4550,
      status: 'approved',
    },
    {
      entry_date: '2026-11-25',
      episode_code: 'ALL',
      category: 'grant',
      vendor: 'Korean Cultural Arts Fund',
      description: 'Pilot educational heritage grant',
      amount_cents: 100000,
      status: 'paid',
    },
  ];

  it('computes accurate totals by expense, income, net, category, status, and episode', () => {
    const summary = summarizeLedger(sampleEntries, SEED_EPISODES);
    expect(summary.totalExpenseCents).toBe(24550);
    expect(summary.totalIncomeCents).toBe(100000);
    expect(summary.netCents).toBe(75450);

    expect(summary.byStatus.paid.count).toBe(2);
    expect(summary.byStatus.paid.netCents).toBe(80000);
    expect(summary.byStatus.approved.count).toBe(1);
    expect(summary.byStatus.approved.netCents).toBe(-4550);

    const ep1 = summary.byEpisode.find((e) => e.episode_code === 'EP001')!;
    expect(ep1.spendCents).toBe(24550);
    expect(ep1.entryCount).toBe(2);
  });

  it('formats USD cents cleanly with optional plus sign', () => {
    expect(formatUsdFromCents(125000)).toBe('$1,250.00');
    expect(formatUsdFromCents(125000, true)).toBe('+$1,250.00');
    expect(formatUsdFromCents(-4550)).toBe('-$45.50');
    expect(formatUsdFromCents(0)).toBe('$0.00');
  });

  it('exports RFC 4180 CSV with proper quoting for commas and double quotes', () => {
    const csv = exportLedgerCsv(sampleEntries);
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe(
      'entry_date,type,episode_code,category,vendor,description,amount_usd,amount_cents,status',
    );
    // Vendor with comma + description with quotes must be escaped properly
    expect(lines[1]).toBe(
      '2026-11-20,expense,EP001,reviewer_fee,"Master Kim, 6th Dan","ITF review for ""The Seed"" (SD-01)",-200.00,-20000,paid',
    );
    expect(lines[2]).toContain(',expense,EP001,ai_video,Hanzo AI,Pilot animatic test renders,-45.50,-4550,approved');
    expect(lines[3]).toContain(',income,ALL,grant,Korean Cultural Arts Fund,Pilot educational heritage grant,1000.00,100000,paid');
  });
});
