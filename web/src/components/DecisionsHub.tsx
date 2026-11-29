import { useState } from 'react';
import {
  CheckCircle2,
  CircleDashed,
  Lock,
  Sparkles,
  Unlock,
} from 'lucide-react';
import type { DecisionRecord, DecisionStatus } from '../types/studio';

interface DecisionsHubProps {
  decisions: DecisionRecord[];
  defaultDeciderName: string;
  onSaveDecision: (decision: DecisionRecord) => Promise<void>;
}

export function DecisionsHub({
  decisions,
  defaultDeciderName,
  onSaveDecision,
}: DecisionsHubProps) {
  const [filter, setFilter] = useState<'all' | DecisionStatus>('all');
  const [drafts, setDrafts] = useState<Record<string, { decision: string; decided_by: string }>>({});
  const [savingCode, setSavingCode] = useState<string | null>(null);

  const decidedCount = decisions.filter((d) => d.status === 'decided').length;
  const openCount = decisions.length - decidedCount;

  const visible = decisions.filter((d) => (filter === 'all' ? true : d.status === filter));

  function getDraft(item: DecisionRecord) {
    return (
      drafts[item.code] ?? {
        decision: item.decision,
        decided_by: item.decided_by || defaultDeciderName || 'Randy',
      }
    );
  }

  function updateDraft(code: string, patch: Partial<{ decision: string; decided_by: string }>, base: DecisionRecord) {
    setDrafts((prev) => ({
      ...prev,
      [code]: {
        decision: prev[code]?.decision ?? base.decision,
        decided_by: prev[code]?.decided_by ?? (base.decided_by || defaultDeciderName || 'Randy'),
        ...patch,
      },
    }));
  }

  async function commitDecision(
    item: DecisionRecord,
    nextStatus: DecisionStatus,
    overrideDecisionText?: string,
  ) {
    const d = getDraft(item);
    const finalDecision = (overrideDecisionText ?? d.decision).trim();
    setSavingCode(item.code);
    try {
      await onSaveDecision({
        ...item,
        decision: finalDecision,
        status: nextStatus,
        decided_by: nextStatus === 'decided' ? (d.decided_by.trim() || 'Randy') : d.decided_by.trim(),
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[item.code];
        return next;
      });
    } finally {
      setSavingCode(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Progress Bar */}
      <section className="studio-surface rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-50">
              Phase 0 Owner Decisions Hub (D1–D10)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Directly from <code className="font-mono text-amber-200">docs/flowering-warrior-knights-plan.md</code> — lock decisions live into <code className="font-mono text-slate-300">pbm_decisions</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'open', 'decided'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? 'border border-amber-400/45 bg-amber-400/15 text-amber-100'
                    : 'border border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab}{' '}
                <span className="font-mono opacity-75">
                  ({tab === 'all' ? decisions.length : tab === 'open' ? openCount : decidedCount})
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Decision Readiness</span>
            <span className="font-mono font-bold text-amber-200">
              {decidedCount}/{decisions.length} Locked ({Math.round((decidedCount / Math.max(decisions.length, 1)) * 100)}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
              style={{
                width: `${(decidedCount / Math.max(decisions.length, 1)) * 100}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* Decision Cards Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {visible.map((item) => {
          const isDecided = item.status === 'decided';
          const draft = getDraft(item);
          const busy = savingCode === item.code;

          return (
            <article
              key={item.code}
              className={`studio-card flex flex-col gap-3 rounded-2xl p-4 ${
                isDecided ? 'border-emerald-500/30' : 'border-amber-400/20'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-amber-400/15 px-2 py-0.5 font-mono text-xs font-bold text-amber-200 ring-1 ring-amber-400/35">
                      {item.code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-50">{item.topic}</h3>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isDecided
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  }`}
                >
                  {isDecided ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <CircleDashed className="h-3.5 w-3.5" />
                  )}
                  {isDecided ? 'Decided' : 'Open'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                  <span className="font-semibold tracking-wider text-slate-400 uppercase text-[10px]">
                    Options
                  </span>
                  <p className="mt-1 leading-relaxed text-slate-300">{item.options}</p>
                </div>

                <div className="rounded-xl border border-amber-400/20 bg-amber-500/5 p-2.5">
                  <span className="inline-flex items-center gap-1 font-semibold tracking-wider text-amber-300 uppercase text-[10px]">
                    <Sparkles className="h-3 w-3" /> Plan Recommendation
                  </span>
                  <p className="mt-1 leading-relaxed text-amber-100/90">{item.recommendation}</p>
                </div>
              </div>

              {/* Editable Decision Area */}
              <div className="space-y-2 pt-1">
                <label className="block text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Recorded Decision
                </label>
                <textarea
                  rows={2}
                  value={draft.decision}
                  onChange={(e) => updateDraft(item.code, { decision: e.target.value }, item)}
                  placeholder="Enter Randy’s decision or click Adopt Recommendation..."
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">By:</span>
                    <input
                      type="text"
                      value={draft.decided_by}
                      onChange={(e) => updateDraft(item.code, { decided_by: e.target.value }, item)}
                      placeholder="Randy"
                      className="w-28 rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-1 text-xs text-slate-200 focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isDecided ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => commitDecision(item, 'decided', item.recommendation)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/12 px-2.5 py-1.5 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-400/22 disabled:opacity-50"
                      >
                        <Sparkles className="h-3 w-3" />
                        Adopt Rec
                      </button>
                    ) : null}

                    {isDecided ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => commitDecision(item, 'decided')}
                          className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25 disabled:opacity-50"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => commitDecision(item, 'open')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white disabled:opacity-50"
                        >
                          <Unlock className="h-3 w-3" />
                          Reopen
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !draft.decision.trim()}
                        onClick={() => commitDecision(item, 'decided')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-40"
                      >
                        <Lock className="h-3 w-3" />
                        Lock Decision
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
