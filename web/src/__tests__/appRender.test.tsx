import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from '../App';
import { ScriptWorkspace } from '../components/ScriptWorkspace';
import { DecisionsHub } from '../components/DecisionsHub';
import { LoreBible } from '../components/LoreBible';
import { BudgetLedger } from '../components/BudgetLedger';
import { createSeedDataset } from '../data/seed';

describe('Production Studio Views Render Smoke Tests', () => {
  const seed = createSeedDataset();
  const noop = () => {};
  const asyncNoop = async () => {};

  it('renders App root with Season 1 Pipeline Board and all 16 episodes', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('The Flowering Warrior Knights');
    expect(html).toContain('EP001');
    expect(html).toContain('EP016');
    expect(html).toContain('Sign in with Hanzo IAM');
    expect(html).toContain('Preview Mode (Local)');
  });

  it('renders Script & AI Studio with EP001 pilot script and enso-auto assistant', () => {
    const html = renderToStaticMarkup(
      <ScriptWorkspace
        episodes={seed.episodes}
        lore={seed.lore}
        selectedEpisodeCode="EP001"
        session={null}
        onSelectEpisode={noop}
        onSaveScript={asyncNoop}
        onStageChange={noop}
        onToggleGate={noop}
        onSignIn={noop}
        onNotify={noop}
      />,
    );
    expect(html).toContain('The Seed (Pilot)');
    expect(html).toContain('enso-auto');
    expect(html).toContain('MY BUBBLE, MY SPACE!');
  });

  it('renders Decisions Hub D1–D10', () => {
    const html = renderToStaticMarkup(
      <DecisionsHub
        decisions={seed.decisions}
        defaultDeciderName="Randy"
        onSaveDecision={asyncNoop}
      />,
    );
    expect(html).toContain('D1');
    expect(html).toContain('D10');
    expect(html).toContain('Official Show Title');
  });

  it('renders ITF Lore & Safety Bible', () => {
    const html = renderToStaticMarkup(
      <LoreBible lore={seed.lore} onSaveLore={asyncNoop} />,
    );
    expect(html).toContain('ITF Lore &amp; Safety Bible');
    expect(html).toContain('White Belt (10th–9th Kup)');
  });

  it('renders Budget & Ledger view with CSV export', () => {
    const html = renderToStaticMarkup(
      <BudgetLedger
        ledger={seed.ledger}
        episodes={seed.episodes}
        onAddEntry={asyncNoop}
        onUpdateStatus={asyncNoop}
        onDeleteEntry={asyncNoop}
      />,
    );
    expect(html).toContain('Export CSV');
    expect(html).toContain('Total Production Spend');
  });
});
