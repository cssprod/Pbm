import {
  BookOpen,
  CheckSquare,
  Cloud,
  CloudUpload,
  FileEdit,
  Kanban,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  Wallet,
} from 'lucide-react';
import type { IamSession, StudioView } from '../types/studio';

interface StudioHeaderProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  session: IamSession | null;
  isLiveBase: boolean;
  isSyncing: boolean;
  syncStatusText: string | null;
  openDecisionsCount: number;
  publishedCount: number;
  totalEpisodes: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncSeasonOne: () => void;
  onResetPreview: () => void;
}

const NAV_ITEMS: Array<{ id: StudioView; label: string; icon: typeof Kanban }> = [
  { id: 'pipeline', label: 'Season 1 Pipeline', icon: Kanban },
  { id: 'workspace', label: 'Script & AI Studio', icon: FileEdit },
  { id: 'decisions', label: 'Decisions D1–D10', icon: CheckSquare },
  { id: 'lore', label: 'ITF Lore Bible', icon: BookOpen },
  { id: 'ledger', label: 'Budget & Ledger', icon: Wallet },
];

export function StudioHeader({
  activeView,
  onSelectView,
  session,
  isLiveBase,
  isSyncing,
  syncStatusText,
  openDecisionsCount,
  publishedCount,
  totalEpisodes,
  onSignIn,
  onSignOut,
  onSyncSeasonOne,
  onResetPreview,
}: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0A0D16]/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand Crest */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/20 via-slate-900 to-rose-500/20 shadow-inner">
              <Shield className="h-5 w-5 text-amber-300" />
              <span className="absolute -right-1 -bottom-1 rounded-full bg-[#0A0D16] px-1 text-[9px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                화랑
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-50 sm:text-lg">
                  The Flowering Warrior Knights
                </h1>
                <span className="gold-trim-badge hidden rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase sm:inline-flex">
                  Season 1 Studio
                </span>
              </div>
              <p className="text-xs text-slate-400">
                ITF Taekwon-Do Anime Pipeline · {totalEpisodes} Episodes · {publishedCount} Published
              </p>
            </div>
          </div>

          {/* Auth & Hanzo Base Sync Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {isLiveBase ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200">
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                Hanzo Base Live
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-600/60 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Preview Mode (Local)
              </span>
            )}

            {session ? (
              <>
                <button
                  type="button"
                  onClick={onSyncSeasonOne}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-400/15 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25 disabled:opacity-50"
                >
                  {isSyncing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="h-3.5 w-3.5" />
                  )}
                  {isSyncing ? syncStatusText || 'Syncing...' : 'Sync Season 1 to Hanzo Base'}
                </button>
                <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-200">
                  <span className="max-w-[140px] truncate font-medium">{session.user.name}</span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign out of Hanzo IAM"
                    className="rounded p-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onResetPreview}
                  title="Reset local preview edits to canonical Season 1 seed"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset Seed</span>
                </button>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-300 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign in with Hanzo IAM
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Studio sections" className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border border-amber-400/40 bg-amber-400/15 text-amber-100 shadow-sm'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {item.id === 'decisions' && openDecisionsCount > 0 ? (
                  <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {openDecisionsCount} open
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
