import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Download,
  Eye,
  FileCode2,
  Loader2,
  Lock,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  EpisodeRecord,
  EpisodeStage,
  GateKey,
  IamSession,
  LoreRecord,
} from '../types/studio';
import {
  BELT_MAP,
  HUMAN_GATES,
  PIPELINE_STAGES,
  canPublishEpisode,
  estimateScriptMetrics,
} from '../lib/pipeline';
import {
  HANZO_AI_MODEL,
  type AiDraftPreset,
  buildGroundedSystemPrompt,
  runHanzoAiDraft,
} from '../lib/hanzoAi';

interface ScriptWorkspaceProps {
  episodes: EpisodeRecord[];
  lore: LoreRecord[];
  selectedEpisodeCode: string;
  session: IamSession | null;
  onSelectEpisode: (code: string) => void;
  onSaveScript: (episode: EpisodeRecord, nextScript: string, nextSynopsis: string) => Promise<void>;
  onStageChange: (episode: EpisodeRecord, nextStage: EpisodeStage) => void;
  onToggleGate: (episode: EpisodeRecord, gateKey: GateKey) => void;
  onSignIn: () => void;
  onNotify: (tone: 'success' | 'warning' | 'error' | 'info', title: string, detail?: string) => void;
}

const AI_PRESETS: Array<{ id: AiDraftPreset; label: string; hint: string }> = [
  { id: 'brief', label: 'Episode Brief', hint: 'Story Circle v2 brief + 3 shorts' },
  { id: 'script', label: 'Full Script', hint: '4:30 SC01–SC09 + SD safety lesson' },
  { id: 'storyboard', label: 'Storyboard Sheet', hint: 'Shot-by-shot camera & style prompts' },
  { id: 'qa', label: 'Safety & Lore QA', hint: 'Audit red-lines, [VERIFY] & pacing' },
];

function StudioScriptPreview({ markdown }: { markdown: string }) {
  if (!markdown.trim()) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-8 text-center">
        <Sparkles className="h-8 w-8 text-amber-300/60" />
        <p className="mt-3 text-sm font-semibold text-slate-200">No script drafted yet</p>
        <p className="mt-1 max-w-sm text-xs text-slate-400">
          Start writing in the Markdown editor or use the Hanzo AI Draft Assistant (enso-auto) grounded in verified ITF lore.
        </p>
      </div>
    );
  }

  const lines = markdown.split('\n');
  return (
    <div className="space-y-1.5 font-sans text-sm leading-relaxed text-slate-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;
        if (trimmed === '---') {
          return <hr key={idx} className="my-4 border-slate-800" />;
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={idx} className="mt-2 text-xl font-bold text-amber-200">
              {trimmed.slice(2)}
            </h1>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="mt-5 border-b border-slate-800 pb-1.5 text-base font-bold text-slate-50"
            >
              {trimmed.slice(3)}
            </h2>
          );
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="mt-4 inline-flex rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-amber-200"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={idx} className="mt-3 text-xs font-bold tracking-wide text-sky-300 uppercase">
              {trimmed.slice(5)}
            </h4>
          );
        }
        if (trimmed.startsWith('[VISUAL]')) {
          return (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg bg-sky-500/8 px-2.5 py-1.5 text-xs text-sky-100"
            >
              <span className="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                VISUAL
              </span>
              <span>{trimmed.slice(8).trim()}</span>
            </div>
          );
        }
        if (trimmed.startsWith('[SFX]') || trimmed.startsWith('[MUSIC]')) {
          const isMusic = trimmed.startsWith('[MUSIC]');
          const tag = isMusic ? 'MUSIC' : 'SFX';
          const content = trimmed.slice(isMusic ? 7 : 5).trim();
          return (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg bg-violet-500/8 px-2.5 py-1 text-xs text-violet-100"
            >
              <span className="shrink-0 rounded bg-violet-500/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-300">
                {tag}
              </span>
              <span>{content}</span>
            </div>
          );
        }
        if (trimmed.startsWith('[TEXT]')) {
          return (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs text-amber-100"
            >
              <span className="shrink-0 rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                ON-SCREEN
              </span>
              <span className="font-semibold">{trimmed.slice(6).trim()}</span>
            </div>
          );
        }
        if (trimmed.startsWith('- [ ] ') || trimmed.startsWith('- [x] ')) {
          const checked = trimmed.startsWith('- [x] ');
          return (
            <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
              {checked ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
              )}
              <span>{trimmed.slice(6)}</span>
            </div>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-amber-400/50 pl-3 text-xs italic text-slate-300"
            >
              {trimmed.slice(2)}
            </blockquote>
          );
        }
        const dialogueMatch = trimmed.match(/^([A-Z0-9\s'/-]{2,})(\([^)]*\))?:\s*(.+)$/);
        if (dialogueMatch) {
          return (
            <p key={idx} className="pl-2 text-sm">
              <span className="font-mono text-xs font-bold text-emerald-300">
                {dialogueMatch[1].trim()}
              </span>{' '}
              {dialogueMatch[2] ? (
                <span className="text-xs italic text-slate-400">{dialogueMatch[2]} </span>
              ) : null}
              <span className="text-slate-100">{dialogueMatch[3]}</span>
            </p>
          );
        }
        if (trimmed.startsWith('|')) {
          return (
            <div
              key={idx}
              className="overflow-x-auto font-mono text-[11px] text-slate-300"
            >
              {trimmed}
            </div>
          );
        }
        return (
          <p key={idx} className="text-xs text-slate-300">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

export function ScriptWorkspace({
  episodes,
  lore,
  selectedEpisodeCode,
  session,
  onSelectEpisode,
  onSaveScript,
  onStageChange,
  onToggleGate,
  onSignIn,
  onNotify,
}: ScriptWorkspaceProps) {
  const episode =
    episodes.find((e) => e.code === selectedEpisodeCode) ?? episodes[0];

  const [draftScript, setDraftScript] = useState(episode?.script_md ?? '');
  const [draftSynopsis, setDraftSynopsis] = useState(episode?.synopsis ?? '');
  const [paneMode, setPaneMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [isSaving, setIsSaving] = useState(false);

  // Hanzo AI Assistant state
  const [aiPreset, setAiPreset] = useState<AiDraftPreset>('brief');
  const [customInstruction, setCustomInstruction] = useState('');
  const [aiOutput, setAiOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  useEffect(() => {
    setDraftScript(episode?.script_md ?? '');
    setDraftSynopsis(episode?.synopsis ?? '');
    setAiOutput('');
  }, [episode?.code, episode?.script_md, episode?.synopsis]);

  const relevantLore = useMemo(() => {
    if (!episode) return [];
    const tokens = [
      episode.belt.toLowerCase(),
      episode.tenet.toLowerCase(),
      episode.pattern.toLowerCase().split(' ')[0] ?? '',
      episode.safety_lesson.toLowerCase().split(' ')[0] ?? '',
    ].filter(Boolean);

    return lore.filter((item) => {
      const hay = `${item.slug} ${item.title} ${item.summary}`.toLowerCase();
      return tokens.some((t) => hay.includes(t)) || item.slug === 'safety-ground-rules';
    });
  }, [episode, lore]);

  if (!episode) {
    return null;
  }

  const beltMeta = BELT_MAP[episode.belt];
  const metrics = estimateScriptMetrics(draftScript);
  const isDirty =
    draftScript !== episode.script_md || draftSynopsis !== episode.synopsis;
  const publishUnlocked = canPublishEpisode(episode.gates);

  async function handleSave() {
    setIsSaving(true);
    try {
      await onSaveScript(episode, draftScript, draftSynopsis);
    } finally {
      setIsSaving(false);
    }
  }

  function handleExportMarkdown() {
    const blob = new Blob([draftScript || `# ${episode.code} ${episode.title}\n\n${draftSynopsis}\n`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${episode.code.toLowerCase()}-script.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleGenerateAi(preset: AiDraftPreset) {
    if (!session) {
      onNotify(
        'warning',
        'Hanzo IAM sign-in required for Hanzo AI',
        'Sign in with Hanzo IAM to invoke api.hanzo.ai (model: enso-auto) with your producer token.',
      );
      return;
    }

    setAiPreset(preset);
    setIsGenerating(true);
    try {
      const result = await runHanzoAiDraft({
        preset,
        episode: { ...episode, script_md: draftScript, synopsis: draftSynopsis },
        relevantLore,
        customInstruction,
        accessToken: session.accessToken,
      });
      setAiOutput(result);
      onNotify('success', `Hanzo AI (${HANZO_AI_MODEL}) draft ready`, 'Review and insert into the editor below.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      onNotify('error', 'Hanzo AI generation failed', msg);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Episode Rail */}
      <aside className="studio-surface rounded-2xl p-3 lg:col-span-3">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Season 1 Episodes
          </h2>
          <span className="font-mono text-[11px] text-slate-500">16 eps</span>
        </div>
        <div className="flex max-h-[240px] flex-col gap-1 overflow-y-auto pr-1 lg:max-h-[760px]">
          {episodes.map((ep) => {
            const active = ep.code === episode.code;
            const bm = BELT_MAP[ep.belt];
            return (
              <button
                key={ep.code}
                type="button"
                onClick={() => onSelectEpisode(ep.code)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-amber-400/50 bg-amber-400/12 text-slate-50'
                    : 'border-transparent bg-slate-950/40 text-slate-300 hover:border-slate-800 hover:bg-slate-900/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: bm.hex }}
                    />
                    <span className="font-mono text-[11px] font-bold text-amber-200">
                      {ep.code}
                    </span>
                    {ep.script_md.trim() ? (
                      <span className="rounded bg-emerald-500/15 px-1 text-[9px] font-semibold text-emerald-300">
                        SCRIPT
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs font-medium">{ep.title}</p>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-slate-500 uppercase">
                  {ep.stage}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Editor & AI Column */}
      <div className="space-y-4 lg:col-span-9">
        {/* Episode Header + Gates */}
        <div className="studio-surface rounded-2xl p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-bold text-amber-300">{episode.code}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${beltMeta.badgeClass}`}
                >
                  {episode.belt} Belt
                </span>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                  Tenet: {episode.tenet}
                </span>
                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-200">
                  {episode.safety_lesson}
                </span>
              </div>
              <h2 className="mt-1.5 text-xl font-bold text-slate-50">{episode.title}</h2>
              <p className="mt-0.5 text-xs text-slate-400">{episode.pattern}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Episode stage"
                value={episode.stage}
                onChange={(e) => onStageChange(episode, e.target.value as EpisodeStage)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-amber-400/60 focus:outline-none"
              >
                {PIPELINE_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.id === 'published' && !publishUnlocked
                      ? `🔒 ${st.label} (needs 4/4 gates)`
                      : st.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
              >
                <Download className="h-3.5 w-3.5" />
                Export .md
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !isDirty}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-45"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {isDirty ? 'Save Changes' : 'Saved'}
              </button>
            </div>
          </div>

          {/* Synopsis Editor */}
          <div className="mt-3">
            <label
              htmlFor="episode-synopsis"
              className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
            >
              Logline & Real-World Ripple
            </label>
            <textarea
              id="episode-synopsis"
              rows={2}
              value={draftSynopsis}
              onChange={(e) => setDraftSynopsis(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs text-slate-200 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          {/* Inline 4 Human Gates */}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {HUMAN_GATES.map((gate) => {
              const checked = episode.gates[gate.key];
              return (
                <button
                  key={gate.key}
                  type="button"
                  onClick={() => onToggleGate(episode, gate.key)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    checked
                      ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{gate.label}</div>
                    <div className="truncate text-[10px] opacity-75">{gate.owner}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hanzo AI Draft Assistant Panel */}
        <div className="studio-surface rounded-2xl border-amber-400/25 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                <Wand2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">
                  Hanzo AI Draft Assistant · <span className="font-mono text-amber-300">{HANZO_AI_MODEL}</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Grounded in {relevantLore.length} verified ITF lore entries + child-safety red lines (`api.hanzo.ai/v1/chat/completions`)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPromptPreview((v) => !v)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
              >
                {showPromptPreview ? 'Hide Grounded Context' : 'Inspect Grounded Context'}
              </button>
              {!session ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40 hover:bg-amber-400/30"
                >
                  <Lock className="h-3 w-3" />
                  Sign in to Run AI
                </button>
              ) : null}
            </div>
          </div>

          {showPromptPreview ? (
            <pre className="mt-3 max-h-44 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] whitespace-pre-wrap text-slate-300">
              {buildGroundedSystemPrompt(episode, relevantLore)}
            </pre>
          ) : null}

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {AI_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateAi(preset.id)}
                className={`rounded-xl border px-3 py-2 text-left transition disabled:opacity-50 ${
                  aiPreset === preset.id && isGenerating
                    ? 'border-amber-400/60 bg-amber-400/15'
                    : 'border-slate-800 bg-slate-950/70 hover:border-amber-400/40 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  {isGenerating && aiPreset === preset.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  {preset.label}
                </div>
                <p className="mt-0.5 text-[10px] text-slate-400">{preset.hint}</p>
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder='Custom rewrite prompt (e.g. "Add a funnier Bo comic beat in SC04 and tighten lines <= 10 words")'
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerateAi('custom')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/25 disabled:opacity-50"
            >
              {isGenerating && aiPreset === 'custom' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wand2 className="h-3.5 w-3.5" />
              )}
              Run Custom Prompt
            </button>
          </div>

          {aiOutput ? (
            <div className="mt-3 rounded-xl border border-amber-400/35 bg-slate-950/90 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-200">
                  Hanzo AI Draft Output ({HANZO_AI_MODEL})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftScript((prev) => (prev ? `${prev}\n\n---\n\n${aiOutput}` : aiOutput));
                      onNotify('info', 'Appended AI draft to script editor', 'Click Save Changes to persist.');
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400/40"
                  >
                    Append
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftScript(aiOutput);
                      onNotify('info', 'Replaced editor with AI draft', 'Click Save Changes to persist.');
                    }}
                    className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/30"
                  >
                    Replace Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(aiOutput);
                      onNotify('success', 'Copied AI output to clipboard');
                    }}
                    className="rounded-lg border border-slate-700 p-1 text-slate-300 hover:text-white"
                    title="Copy output"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <pre className="max-h-72 overflow-auto font-mono text-xs whitespace-pre-wrap text-slate-200">
                {aiOutput}
              </pre>
            </div>
          ) : null}
        </div>

        {/* Script Editor + Studio Preview */}
        <div className="studio-surface overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-4 py-2.5">
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 font-mono text-slate-200">
                <Clock className="h-3.5 w-3.5 text-amber-300" />
                Est. {metrics.formattedRuntime}
              </span>
              <span>·</span>
              <span className="font-mono">{metrics.spokenWords} spoken words</span>
              <span>·</span>
              <span className="font-mono">{metrics.sceneCount} scenes</span>
            </div>

            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/90 p-0.5">
              {(['split', 'edit', 'preview'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaneMode(mode)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                    paneMode === mode
                      ? 'bg-amber-400/20 text-amber-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'edit' ? (
                    <FileCode2 className="h-3 w-3" />
                  ) : mode === 'preview' ? (
                    <Eye className="h-3 w-3" />
                  ) : null}
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`grid ${
              paneMode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {paneMode !== 'preview' ? (
              <div className={paneMode === 'split' ? 'border-b border-slate-800 xl:border-r xl:border-b-0' : ''}>
                <textarea
                  aria-label="Episode script markdown editor"
                  value={draftScript}
                  onChange={(e) => setDraftScript(e.target.value)}
                  placeholder="# EP### Script&#10;&#10;## SC01 COLD OPEN (0:00-0:10)&#10;[VISUAL] ..."
                  className="h-[560px] w-full resize-y bg-[#0B101D] p-4 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-600 focus:outline-none"
                />
              </div>
            ) : null}

            {paneMode !== 'edit' ? (
              <div className="h-[560px] overflow-y-auto bg-[#0D1322]/75 p-5">
                <StudioScriptPreview markdown={draftScript} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
