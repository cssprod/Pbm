import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  FileText,
  Kanban,
  List,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  BeltColor,
  EpisodeRecord,
  EpisodeStage,
  GateKey,
} from '../types/studio';
import {
  BELT_MAP,
  HUMAN_GATES,
  PIPELINE_STAGES,
  canPublishEpisode,
  countPassedGates,
} from '../lib/pipeline';
import { formatUsdFromCents } from '../lib/ledger';
import { BeltBar } from './BeltBar';

interface PipelineBoardProps {
  episodes: EpisodeRecord[];
  onStageChange: (episode: EpisodeRecord, nextStage: EpisodeStage) => void;
  onToggleGate: (episode: EpisodeRecord, gateKey: GateKey) => void;
  onOpenWorkspace: (episodeCode: string) => void;
}

export function PipelineBoard({
  episodes,
  onStageChange,
  onToggleGate,
  onOpenWorkspace,
}: PipelineBoardProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [selectedBelt, setSelectedBelt] = useState<BeltColor | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (selectedBelt !== 'ALL' && ep.belt !== selectedBelt) return false;
      if (!q) return true;
      return (
        ep.code.toLowerCase().includes(q) ||
        ep.title.toLowerCase().includes(q) ||
        ep.pattern.toLowerCase().includes(q) ||
        ep.tenet.toLowerCase().includes(q) ||
        ep.safety_lesson.toLowerCase().includes(q)
      );
    });
  }, [episodes, selectedBelt, query]);

  const totalGatesPassed = episodes.reduce((sum, ep) => sum + countPassedGates(ep.gates), 0);
  const totalBudget = episodes.reduce((sum, ep) => sum + (ep.budget_cents || 0), 0);
  const readyToPublish = episodes.filter((ep) => canPublishEpisode(ep.gates)).length;

  return (
    <div className="space-y-5">
      {/* Belt Progression Strip */}
      <BeltBar
        episodes={episodes}
        selectedBelt={selectedBelt}
        onSelectBelt={setSelectedBelt}
      />

      {/* Toolbar & KPIs */}
      <div className="studio-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="text-slate-400">Human Gates:</span>
            <span className="font-mono font-bold text-slate-100">
              {totalGatesPassed}/{episodes.length * 4}
            </span>
          </div>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-300" />
            <span className="text-slate-400">Publish-Ready:</span>
            <span className="font-mono font-bold text-amber-200">
              {readyToPublish}/{episodes.length}
            </span>
          </div>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center gap-2">
            <span className="text-slate-400">S1 Budget Allocation:</span>
            <span className="font-mono font-bold text-slate-100">
              {formatUsdFromCents(totalBudget)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search EP, pattern, tenet, SD..."
              className="w-56 rounded-lg border border-slate-700/80 bg-slate-950/80 py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-950/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'kanban'
                  ? 'bg-amber-400/20 text-amber-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-amber-400/20 text-amber-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
          </div>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="flex gap-3.5 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const stageEps = filtered.filter((ep) => ep.stage === stage.id);
            const isPublishedCol = stage.id === 'published';

            return (
              <div
                key={stage.id}
                className="flex w-[290px] shrink-0 flex-col rounded-2xl border border-slate-800/90 bg-[#0E1322]/90"
              >
                <div className={`border-b px-3.5 py-3 ${stage.accentClass}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {isPublishedCol ? (
                        <Lock className="h-3.5 w-3.5 text-amber-300" />
                      ) : null}
                      <h3 className="text-xs font-bold tracking-wide uppercase">
                        {stage.label}
                      </h3>
                    </div>
                    <span className="rounded-full bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-300">
                      {stageEps.length}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{stage.description}</p>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-3">
                  {stageEps.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-800/90 px-3 py-6 text-center text-xs text-slate-500">
                      {isPublishedCol
                        ? 'Requires 4/4 Human Gates'
                        : 'No episodes in stage'}
                    </div>
                  ) : (
                    stageEps.map((ep) => {
                      const beltMeta = BELT_MAP[ep.belt];
                      const passed = countPassedGates(ep.gates);
                      const publishUnlocked = canPublishEpisode(ep.gates);
                      const highSensitivity = ep.pattern.toLowerCase().includes('sensitivity') || ep.code === 'EP012';

                      return (
                        <article
                          key={ep.code}
                          className="studio-card flex flex-col gap-2.5 rounded-xl p-3"
                        >
                          {/* Top row */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-amber-200">
                              {ep.code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${beltMeta.badgeClass}`}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: beltMeta.hex }}
                              />
                              {ep.belt}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-sm font-bold leading-snug text-slate-100">
                              {ep.title}
                            </h4>
                            <p className="mt-0.5 text-[11px] text-slate-400">{ep.pattern}</p>
                          </div>

                          {highSensitivity ? (
                            <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-200">
                              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                              High Sensitivity — Values Only
                            </div>
                          ) : null}

                          <div className="flex flex-wrap gap-1 text-[10px]">
                            <span className="rounded-md bg-slate-800/90 px-1.5 py-0.5 text-slate-200">
                              Tenet: {ep.tenet}
                            </span>
                            <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-sky-200">
                              {ep.safety_lesson}
                            </span>
                          </div>

                          {/* 4 Mandatory Human Gates */}
                          <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2">
                            <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold">
                              <span className="text-slate-400">HUMAN GATES</span>
                              <span
                                className={
                                  publishUnlocked ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {passed}/4 {publishUnlocked ? 'UNLOCKED' : 'LOCKED'}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {HUMAN_GATES.map((gate) => {
                                const checked = ep.gates[gate.key];
                                return (
                                  <button
                                    key={gate.key}
                                    type="button"
                                    onClick={() => onToggleGate(ep, gate.key)}
                                    title={`${gate.label} (${gate.owner})`}
                                    className={`flex items-center gap-1 rounded-md border px-1.5 py-1 text-left text-[10px] font-medium transition ${
                                      checked
                                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
                                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                                    }`}
                                  >
                                    {checked ? (
                                      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                                    ) : (
                                      <Circle className="h-3 w-3 shrink-0 text-slate-600" />
                                    )}
                                    <span className="truncate">{gate.shortLabel}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Stage mover + Open Workspace */}
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <select
                              aria-label={`Change stage for ${ep.code}`}
                              value={ep.stage}
                              onChange={(e) =>
                                onStageChange(ep, e.target.value as EpisodeStage)
                              }
                              className="min-w-0 flex-1 rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-1 text-[11px] font-medium text-slate-200 focus:border-amber-400/60 focus:outline-none"
                            >
                              {PIPELINE_STAGES.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.id === 'published' && !publishUnlocked
                                    ? `🔒 ${st.label} (4/4 req)`
                                    : st.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => onOpenWorkspace(ep.code)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20"
                            >
                              <FileText className="h-3 w-3" />
                              Script
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="studio-surface overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Episode</th>
                  <th className="px-3 py-3">Belt</th>
                  <th className="px-3 py-3">Pattern & Tenet</th>
                  <th className="px-3 py-3">Safety Lesson</th>
                  <th className="px-3 py-3">Stage</th>
                  <th className="px-3 py-3">4 Mandatory Human Gates</th>
                  <th className="px-3 py-3 text-right">Budget</th>
                  <th className="px-4 py-3 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((ep) => {
                  const beltMeta = BELT_MAP[ep.belt];
                  const publishUnlocked = canPublishEpisode(ep.gates);
                  return (
                    <tr key={ep.code} className="transition hover:bg-slate-900/50">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-amber-200">{ep.code}</div>
                        <div className="font-semibold text-slate-100">{ep.title}</div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${beltMeta.badgeClass}`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: beltMeta.hex }}
                          />
                          {ep.belt}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-slate-200">{ep.pattern}</div>
                        <div className="text-[11px] text-slate-400">Tenet: {ep.tenet}</div>
                      </td>
                      <td className="px-3 py-3 text-sky-200">{ep.safety_lesson}</td>
                      <td className="px-3 py-3">
                        <select
                          aria-label={`Stage for ${ep.code}`}
                          value={ep.stage}
                          onChange={(e) =>
                            onStageChange(ep, e.target.value as EpisodeStage)
                          }
                          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-medium text-slate-200 focus:border-amber-400/60 focus:outline-none"
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.id === 'published' && !publishUnlocked
                                ? `🔒 ${st.label}`
                                : st.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {HUMAN_GATES.map((gate) => {
                            const checked = ep.gates[gate.key];
                            return (
                              <button
                                key={gate.key}
                                type="button"
                                onClick={() => onToggleGate(ep, gate.key)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                                  checked
                                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
                                    : 'border-slate-700/80 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {checked ? (
                                  <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Circle className="h-3 w-3 text-slate-600" />
                                )}
                                {gate.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-slate-200">
                        {formatUsdFromCents(ep.budget_cents)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenWorkspace(ep.code)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
