import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSeedDataset } from '../data/seed';

describe('Season 1 Seed Data Integrity', () => {
  const seed = createSeedDataset();

  it('contains exactly 16 Season 1 episodes (EP001–EP016) across White → Red belts', () => {
    expect(seed.episodes).toHaveLength(16);

    const codes = seed.episodes.map((e) => e.code);
    expect(new Set(codes).size).toBe(16);
    expect(codes[0]).toBe('EP001');
    expect(codes[15]).toBe('EP016');

    const beltCounts = seed.episodes.reduce<Record<string, number>>((acc, ep) => {
      acc[ep.belt] = (acc[ep.belt] ?? 0) + 1;
      return acc;
    }, {});

    // Per docs/flowering-warrior-knights-plan.md: White 4, Yellow 3, Green 3, Blue 3, Red 3
    expect(beltCounts).toEqual({
      White: 4,
      Yellow: 3,
      Green: 3,
      Blue: 3,
      Red: 3,
    });

    // Sequential order_num 1..16
    expect(seed.episodes.map((e) => e.order_num)).toEqual(
      Array.from({ length: 16 }, (_, i) => i + 1),
    );
  });

  it('preloads EP001 pilot script verbatim from episodes/EP001-pilot-script.md', () => {
    const ep1 = seed.episodes[0];
    expect(ep1.code).toBe('EP001');
    expect(ep1.belt).toBe('White');
    expect(ep1.tenet).toBe('Courtesy');
    expect(ep1.safety_lesson).toContain('SD-01');
    expect(ep1.script_md).toContain('My bubble, my space!');
    expect(ep1.script_md).toContain('I shall never misuse Taekwon-Do');
    expect(ep1.script_md).toContain('Gate 1 — Script Approval');
    expect(ep1.script_md).toContain('Gate 2 — ITF Instructor Sign-Off');
    expect(ep1.script_md).toContain('Gate 4 — Final Publish Approval');

    // Verify byte-exact alignment with repo canonical script
    const canonicalPath = resolve(process.cwd(), '../episodes/EP001-pilot-script.md');
    const canonical = readFileSync(canonicalPath, 'utf8');
    expect(ep1.script_md).toBe(canonical);
  });

  it('contains all 10 decisions (D1–D10) with D1 decided by Randy and D2–D10 open', () => {
    expect(seed.decisions).toHaveLength(10);
    expect(seed.decisions.map((d) => d.code)).toEqual([
      'D1',
      'D2',
      'D3',
      'D4',
      'D5',
      'D6',
      'D7',
      'D8',
      'D9',
      'D10',
    ]);
    expect(seed.decisions[0].status).toBe('decided');
    expect(seed.decisions[0].decided_by).toBe('Randy');
    for (const openDecision of seed.decisions.slice(1)) {
      expect(openDecision.status).toBe('open');
      expect(openDecision.recommendation.length).toBeGreaterThan(20);
    }
  });

  it('covers all 5 lore categories with unique slugs and safety guardrails', () => {
    const slugs = seed.lore.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    const categories = new Set(seed.lore.map((l) => l.category));
    expect(categories).toEqual(new Set(['belt', 'pattern', 'tenet', 'safety', 'character']));

    // Verify all 5 boys + Grandmaster are present in cast profiles
    for (const slug of [
      'character-kai',
      'character-bo',
      'character-leo',
      'character-jun',
      'character-theo',
      'character-grandmaster',
    ]) {
      expect(slugs).toContain(slug);
    }

    // Verify high-sensitivity guardrail on Joong-Gun & unverified flag on Saju exercises
    const joongGun = seed.lore.find((l) => l.slug === 'pattern-joong-gun')!;
    expect(joongGun.body_md).toContain('NEVER depict');
    const saju = seed.lore.find((l) => l.slug === 'pattern-saju-exercises')!;
    expect(saju.verified).toBe(false);
  });

  it('starts planned ledger entries without unauthorized paid charges', () => {
    expect(seed.ledger.length).toBeGreaterThanOrEqual(5);
    for (const row of seed.ledger) {
      expect(row.status).toBe('planned');
      expect(row.entry_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
