import type { BeltColor, EpisodeRecord } from '../types/studio';
import { BELT_PROGRESSION, canPublishEpisode } from '../lib/pipeline';

interface BeltBarProps {
  episodes: EpisodeRecord[];
  selectedBelt: BeltColor | 'ALL';
  onSelectBelt: (belt: BeltColor | 'ALL') => void;
}

export function BeltBar({ episodes, selectedBelt, onSelectBelt }: BeltBarProps) {
  return (
    <section className="studio-surface rounded-2xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-100">
            Season 1 Belt Progression · Seed to Flowering Knight
          </h2>
          <p className="text-xs text-slate-400">
            Click a belt tier to filter the 16-episode slate (White 4 → Yellow 3 → Green 3 → Blue 3 → Red 3)
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectBelt('ALL')}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            selectedBelt === 'ALL'
              ? 'border border-amber-400/45 bg-amber-400/15 text-amber-100'
              : 'border border-slate-700/70 bg-slate-900/60 text-slate-300 hover:text-white'
          }`}
        >
          All 16 Episodes
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {BELT_PROGRESSION.map((meta) => {
          const beltEps = episodes.filter((e) => e.belt === meta.belt);
          const readyCount = beltEps.filter((e) => canPublishEpisode(e.gates)).length;
          const activeCount = beltEps.filter((e) => e.stage !== 'backlog').length;
          const isSelected = selectedBelt === meta.belt;

          return (
            <button
              key={meta.belt}
              type="button"
              onClick={() => onSelectBelt(isSelected ? 'ALL' : meta.belt)}
              style={{
                boxShadow: isSelected ? `0 0 24px ${meta.glowStyle}` : undefined,
              }}
              className={`group relative overflow-hidden rounded-xl border p-3 text-left transition ${
                isSelected
                  ? 'border-amber-300/60 bg-slate-900/95'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-600'
              }`}
            >
              {/* Belt Stripe Accent */}
              <div
                className="mb-2 h-1.5 w-full rounded-full"
                style={{
                  backgroundColor: meta.hex,
                  opacity: isSelected ? 1 : 0.78,
                }}
              />
              <div className="flex items-baseline justify-between gap-1">
                <span className="text-sm font-bold text-slate-100">{meta.belt} Belt</span>
                <span className="font-mono text-[11px] text-slate-400">{meta.hangul}</span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{meta.meaning}</p>
              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-300">
                  {beltEps.length} eps · {activeCount} active
                </span>
                <span className="font-mono text-emerald-300">{readyCount}/{beltEps.length} 4/4</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
