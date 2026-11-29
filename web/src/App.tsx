import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudUpload, Loader2, ShieldCheck } from 'lucide-react';
import type {
  DecisionRecord,
  EpisodeRecord,
  EpisodeStage,
  GateKey,
  IamSession,
  LedgerRecord,
  LedgerStatus,
  LoreRecord,
  StudioDataset,
  StudioView,
  ToastMessage,
} from './types/studio';
import { createSeedDataset } from './data/seed';
import {
  clearIamSession,
  handleHanzoAuthCallback,
  loadIamSession,
  startHanzoLogin,
} from './lib/iam';
import { HanzoBaseClient } from './lib/hanzoBase';
import { applyGateToggle, validateStageTransition } from './lib/pipeline';
import {
  clearPreviewDataset,
  loadPreviewDataset,
  savePreviewDataset,
} from './lib/storage';
import { StudioHeader } from './components/StudioHeader';
import { PipelineBoard } from './components/PipelineBoard';
import { ScriptWorkspace } from './components/ScriptWorkspace';
import { DecisionsHub } from './components/DecisionsHub';
import { LoreBible } from './components/LoreBible';
import { BudgetLedger } from './components/BudgetLedger';
import { ToastBanner } from './components/ToastBanner';

function resolveInitialView(pathname: string): StudioView {
  if (pathname.startsWith('/workspace') || pathname.startsWith('/episodes')) return 'workspace';
  if (pathname.startsWith('/decisions')) return 'decisions';
  if (pathname.startsWith('/lore')) return 'lore';
  if (pathname.startsWith('/ledger') || pathname.startsWith('/budget')) return 'ledger';
  return 'pipeline';
}

export function App() {
  const [session, setSession] = useState<IamSession | null>(() => loadIamSession());
  const [authCallbackBusy, setAuthCallbackBusy] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/auth/callback'),
  );
  const [dataset, setDataset] = useState<StudioDataset>(() =>
    loadPreviewDataset(createSeedDataset()),
  );
  const [isLiveBase, setIsLiveBase] = useState(false);
  const [needsInitialSeedSync, setNeedsInitialSeedSync] = useState(false);
  const [isLoadingBase, setIsLoadingBase] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<StudioView>(() =>
    typeof window !== 'undefined' ? resolveInitialView(window.location.pathname) : 'pipeline',
  );
  const [selectedEpisodeCode, setSelectedEpisodeCode] = useState<string>('EP001');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const baseClient = useMemo(
    () =>
      new HanzoBaseClient({
        baseUrl: '',
        getToken: () => sessionRef.current?.accessToken ?? null,
      }),
    [],
  );

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, detail?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, detail }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6000);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist local preview edits when not running live against Hanzo Base
  useEffect(() => {
    if (!isLiveBase) {
      savePreviewDataset(dataset);
    }
  }, [dataset, isLiveBase]);

  // Handle OIDC PKCE callback on `/auth/callback`
  useEffect(() => {
    if (!window.location.pathname.startsWith('/auth/callback')) return;
    let active = true;

    (async () => {
      try {
        const result = await handleHanzoAuthCallback(window.location.search);
        if (!active) return;
        setSession(result.session);
        window.history.replaceState({}, '', result.returnTo || '/');
        setActiveView(resolveInitialView(result.returnTo || '/'));
        pushToast(
          'success',
          `Signed in as ${result.session.user.name}`,
          'Connected to Hanzo IAM. Loading live Hanzo Base collections...',
        );
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : String(err);
        window.history.replaceState({}, '', '/');
        pushToast('error', 'Hanzo IAM Sign-In Failed', msg);
      } finally {
        if (active) setAuthCallbackBusy(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [pushToast]);

  // Load live Hanzo Base records whenever signed in
  useEffect(() => {
    if (!session || authCallbackBusy) {
      setIsLiveBase(false);
      setNeedsInitialSeedSync(false);
      return;
    }

    let cancelled = false;
    setIsLoadingBase(true);

    (async () => {
      try {
        const remote = await baseClient.loadStudioDataset();
        if (cancelled) return;

        const hasData =
          remote.episodes.length > 0 ||
          remote.decisions.length > 0 ||
          remote.lore.length > 0 ||
          remote.ledger.length > 0;

        setIsLiveBase(true);
        if (hasData) {
          const seed = createSeedDataset();
          setDataset({
            episodes: remote.episodes.length > 0 ? remote.episodes : seed.episodes,
            decisions: remote.decisions.length > 0 ? remote.decisions : seed.decisions,
            lore: remote.lore.length > 0 ? remote.lore : seed.lore,
            ledger: remote.ledger.length > 0 ? remote.ledger : seed.ledger,
          });
          setNeedsInitialSeedSync(
            remote.episodes.length < 16 || remote.decisions.length < 10,
          );
        } else {
          // Base collections are provisioned and ready — keep Season 1 preview visible until 1-click sync
          setNeedsInitialSeedSync(true);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        setIsLiveBase(false);
        pushToast(
          'warning',
          'Hanzo Base unreachable from this origin — using local preview',
          msg,
        );
      } finally {
        if (!cancelled) setIsLoadingBase(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session, authCallbackBusy, baseClient, pushToast]);

  async function handleSignIn() {
    try {
      await startHanzoLogin();
    } catch (err) {
      pushToast(
        'error',
        'Could not launch Hanzo IAM login',
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  function handleSignOut() {
    clearIamSession();
    setSession(null);
    setIsLiveBase(false);
    setNeedsInitialSeedSync(false);
    pushToast('info', 'Signed out of Hanzo IAM', 'Switched back to local Preview Mode.');
  }

  function handleResetPreview() {
    clearPreviewDataset();
    setDataset(createSeedDataset());
    pushToast('info', 'Reset to canonical Season 1 seed', 'All 16 episodes, D1–D10, and ITF lore restored.');
  }

  async function handleSyncSeasonOne() {
    if (!session) {
      pushToast('warning', 'Sign in with Hanzo IAM first', 'Live sync writes to your provisioned Hanzo Base collections.');
      return;
    }
    setIsSyncing(true);
    try {
      const { report, dataset: fresh } = await baseClient.syncSeasonOne(createSeedDataset(), {
        onProgress: (msg) => setSyncStatusText(msg),
      });
      setDataset(fresh);
      setIsLiveBase(true);
      setNeedsInitialSeedSync(false);
      const createdTotal =
        report.episodes.created +
        report.decisions.created +
        report.lore.created +
        report.ledger.created;
      pushToast(
        'success',
        'Season 1 synced to Hanzo Base',
        `Created ${createdTotal} new records (${report.episodes.created} eps, ${report.decisions.created} decisions, ${report.lore.created} lore, ${report.ledger.created} ledger). Existing live records preserved.`,
      );
    } catch (err) {
      pushToast(
        'error',
        'Hanzo Base sync failed',
        err instanceof Error ? err.message : String(err),
      );
    } finally {
      setIsSyncing(false);
      setSyncStatusText(null);
    }
  }

  function handleSelectView(view: StudioView) {
    setActiveView(view);
    const path = view === 'pipeline' ? '/' : `/${view}`;
    if (window.location.pathname !== path) {
      window.history.replaceState({}, '', path);
    }
  }

  async function persistEpisode(updated: EpisodeRecord, previous: EpisodeRecord) {
    setDataset((prev) => ({
      ...prev,
      episodes: prev.episodes.map((ep) => (ep.code === updated.code ? updated : ep)),
    }));

    if (isLiveBase && session) {
      try {
        const saved = await baseClient.saveEpisode(updated);
        setDataset((prev) => ({
          ...prev,
          episodes: prev.episodes.map((ep) => (ep.code === saved.code ? saved : ep)),
        }));
      } catch (err) {
        setDataset((prev) => ({
          ...prev,
          episodes: prev.episodes.map((ep) => (ep.code === previous.code ? previous : ep)),
        }));
        pushToast(
          'error',
          `Could not save ${updated.code} to Hanzo Base`,
          err instanceof Error ? err.message : String(err),
        );
      }
    }
  }

  function handleStageChange(episode: EpisodeRecord, nextStage: EpisodeStage) {
    const check = validateStageTransition(episode, nextStage);
    if (!check.allowed) {
      pushToast('warning', 'Human Gate Enforcement Blocked Publish', check.reason);
      return;
    }
    const updated: EpisodeRecord = { ...episode, stage: nextStage };
    void persistEpisode(updated, episode);
    pushToast('success', `${episode.code} moved to ${nextStage}`);
  }

  function handleToggleGate(episode: EpisodeRecord, gateKey: GateKey) {
    const nextValue = !episode.gates[gateKey];
    const { episode: updated, demotedFromPublished } = applyGateToggle(
      episode,
      gateKey,
      nextValue,
    );
    void persistEpisode(updated, episode);
    if (demotedFromPublished) {
      pushToast(
        'warning',
        `${episode.code} returned to Approved`,
        'Published episodes must maintain all 4 mandatory Human Gates.',
      );
    }
  }

  async function handleSaveScript(
    episode: EpisodeRecord,
    nextScript: string,
    nextSynopsis: string,
  ) {
    const updated: EpisodeRecord = {
      ...episode,
      script_md: nextScript,
      synopsis: nextSynopsis,
    };
    await persistEpisode(updated, episode);
    pushToast(
      'success',
      `Saved ${episode.code} script & synopsis`,
      isLiveBase ? 'Persisted to Hanzo Base (pbm_episodes).' : 'Saved in local preview.',
    );
  }

  async function handleSaveDecision(updated: DecisionRecord) {
    const previous = dataset.decisions.find((d) => d.code === updated.code);
    setDataset((prev) => ({
      ...prev,
      decisions: prev.decisions.map((d) => (d.code === updated.code ? updated : d)),
    }));

    if (isLiveBase && session) {
      try {
        const saved = await baseClient.saveDecision(updated);
        setDataset((prev) => ({
          ...prev,
          decisions: prev.decisions.map((d) => (d.code === saved.code ? saved : d)),
        }));
      } catch (err) {
        if (previous) {
          setDataset((prev) => ({
            ...prev,
            decisions: prev.decisions.map((d) => (d.code === previous.code ? previous : d)),
          }));
        }
        pushToast(
          'error',
          `Failed to persist ${updated.code}`,
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
    }

    pushToast(
      'success',
      `${updated.code} ${updated.status === 'decided' ? 'locked' : 'reopened'}`,
      updated.topic,
    );
  }

  async function handleSaveLore(entry: LoreRecord) {
    const exists = dataset.lore.some((l) => l.slug === entry.slug);
    const previous = dataset.lore;
    setDataset((prev) => ({
      ...prev,
      lore: exists
        ? prev.lore.map((l) => (l.slug === entry.slug ? entry : l))
        : [entry, ...prev.lore],
    }));

    if (isLiveBase && session) {
      try {
        const saved = await baseClient.saveLore(entry);
        setDataset((prev) => ({
          ...prev,
          lore: prev.lore.map((l) => (l.slug === saved.slug ? saved : l)),
        }));
      } catch (err) {
        setDataset((prev) => ({ ...prev, lore: previous }));
        pushToast(
          'error',
          `Failed to save lore entry ${entry.slug}`,
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
    }

    pushToast('success', `Saved lore entry "${entry.title}"`);
  }

  async function handleAddLedgerEntry(entry: LedgerRecord) {
    if (isLiveBase && session) {
      try {
        const saved = await baseClient.saveLedgerEntry(entry);
        setDataset((prev) => ({ ...prev, ledger: [saved, ...prev.ledger] }));
        pushToast('success', 'Logged entry to Hanzo Base (pbm_ledger)');
        return;
      } catch (err) {
        pushToast(
          'error',
          'Could not save ledger entry',
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
    }
    setDataset((prev) => ({
      ...prev,
      ledger: [{ ...entry, id: `local-${Date.now()}` }, ...prev.ledger],
    }));
    pushToast('success', 'Added ledger entry (local preview)');
  }

  async function handleUpdateLedgerStatus(entry: LedgerRecord, status: LedgerStatus) {
    const updated: LedgerRecord = { ...entry, status };
    const previous = dataset.ledger;
    setDataset((prev) => ({
      ...prev,
      ledger: prev.ledger.map((r) => (r === entry ? updated : r)),
    }));

    if (isLiveBase && session && entry.id && !entry.id.startsWith('local-')) {
      try {
        const saved = await baseClient.saveLedgerEntry(updated);
        setDataset((prev) => ({
          ...prev,
          ledger: prev.ledger.map((r) => (r.id === saved.id ? saved : r)),
        }));
      } catch (err) {
        setDataset((prev) => ({ ...prev, ledger: previous }));
        pushToast(
          'error',
          'Could not update ledger status',
          err instanceof Error ? err.message : String(err),
        );
      }
    }
  }

  async function handleDeleteLedgerEntry(entry: LedgerRecord, index: number) {
    const previous = dataset.ledger;
    setDataset((prev) => ({
      ...prev,
      ledger: prev.ledger.filter((r, i) => (entry.id ? r.id !== entry.id : i !== index)),
    }));

    if (isLiveBase && session && entry.id && !entry.id.startsWith('local-')) {
      try {
        await baseClient.deleteLedgerEntry(entry.id);
      } catch (err) {
        setDataset((prev) => ({ ...prev, ledger: previous }));
        pushToast(
          'error',
          'Could not delete ledger entry',
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
    }
    pushToast('info', 'Removed ledger entry');
  }

  if (authCallbackBusy) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="studio-surface flex max-w-sm flex-col items-center rounded-2xl p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
          <h2 className="mt-4 text-base font-bold text-slate-100">
            Completing Hanzo IAM Sign-In...
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Exchanging PKCE authorization code with hanzo.ai
          </p>
        </div>
      </div>
    );
  }

  const openDecisionsCount = dataset.decisions.filter((d) => d.status === 'open').length;
  const publishedCount = dataset.episodes.filter((e) => e.stage === 'published').length;

  return (
    <div className="flex min-h-screen flex-col">
      <StudioHeader
        activeView={activeView}
        onSelectView={handleSelectView}
        session={session}
        isLiveBase={isLiveBase}
        isSyncing={isSyncing}
        syncStatusText={syncStatusText}
        openDecisionsCount={openDecisionsCount}
        publishedCount={publishedCount}
        totalEpisodes={dataset.episodes.length}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSyncSeasonOne={handleSyncSeasonOne}
        onResetPreview={handleResetPreview}
      />

      {/* Contextual Sync / Status Banner */}
      {needsInitialSeedSync && session ? (
        <div className="border-b border-amber-400/30 bg-amber-500/10">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6">
            <div className="flex items-center gap-2 text-amber-100">
              <CloudUpload className="h-4 w-4 text-amber-300" />
              <span>
                Your provisioned Hanzo Base collections are ready for Season 1! Push all 16 episodes, D1–D10, ITF lore, and planned ledger entries in one click.
              </span>
            </div>
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncSeasonOne}
              className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {isSyncing ? syncStatusText || 'Syncing...' : 'Sync Season 1 to Hanzo Base'}
            </button>
          </div>
        </div>
      ) : null}

      {isLoadingBase ? (
        <div className="border-b border-slate-800 bg-slate-900/60">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2 px-4 py-2 text-xs text-slate-300 sm:px-6">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
            Loading live Season 1 records from Hanzo Base...
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {activeView === 'pipeline' ? (
          <PipelineBoard
            episodes={dataset.episodes}
            onStageChange={handleStageChange}
            onToggleGate={handleToggleGate}
            onOpenWorkspace={(code) => {
              setSelectedEpisodeCode(code);
              handleSelectView('workspace');
            }}
          />
        ) : null}

        {activeView === 'workspace' ? (
          <ScriptWorkspace
            episodes={dataset.episodes}
            lore={dataset.lore}
            selectedEpisodeCode={selectedEpisodeCode}
            session={session}
            onSelectEpisode={setSelectedEpisodeCode}
            onSaveScript={handleSaveScript}
            onStageChange={handleStageChange}
            onToggleGate={handleToggleGate}
            onSignIn={handleSignIn}
            onNotify={pushToast}
          />
        ) : null}

        {activeView === 'decisions' ? (
          <DecisionsHub
            decisions={dataset.decisions}
            defaultDeciderName={session?.user.name ?? 'Randy'}
            onSaveDecision={handleSaveDecision}
          />
        ) : null}

        {activeView === 'lore' ? (
          <LoreBible lore={dataset.lore} onSaveLore={handleSaveLore} />
        ) : null}

        {activeView === 'ledger' ? (
          <BudgetLedger
            ledger={dataset.ledger}
            episodes={dataset.episodes}
            onAddEntry={handleAddLedgerEntry}
            onUpdateStatus={handleUpdateLedgerStatus}
            onDeleteEntry={handleDeleteLedgerEntry}
          />
        ) : null}
      </main>

      {/* Studio Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080B12]/90">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11px] text-slate-500 sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              YouTube Made for Kids · Zero child data collected · ITF-style Taekwon-Do lore verified · Human-gated publishing
            </span>
          </div>
          <div className="font-mono text-slate-500">
            cssprod-pbm.hanzo.app · Hanzo Base + IAM + AI
          </div>
        </div>
      </footer>

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
