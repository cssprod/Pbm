import type {
  BeltColor,
  EpisodeGates,
  EpisodeRecord,
  EpisodeStage,
  GateKey,
} from '../types/studio';

export interface BeltMeta {
  belt: BeltColor;
  korean: string;
  hangul: string;
  meaning: string;
  kidMeaning: string;
  episodeCount: number;
  hex: string;
  badgeClass: string;
  ringClass: string;
  glowStyle: string;
}

export const BELT_PROGRESSION: BeltMeta[] = [
  {
    belt: 'White',
    korean: 'Huin Ti',
    hangul: '흰띠',
    meaning: 'Innocence — beginning student',
    kidMeaning: 'A blank page & a seed resting in the snow',
    episodeCount: 4,
    hex: '#F8FAFC',
    badgeClass: 'bg-slate-100/15 text-slate-100 border-slate-200/40',
    ringClass: 'ring-slate-200/40',
    glowStyle: 'rgba(248, 250, 252, 0.14)',
  },
  {
    belt: 'Yellow',
    korean: 'Noran Ti',
    hangul: '노란띠',
    meaning: 'Earth — foundation taking root',
    kidMeaning: 'Your roots are growing strong in golden soil',
    episodeCount: 3,
    hex: '#FACC15',
    badgeClass: 'bg-yellow-400/15 text-yellow-200 border-yellow-400/40',
    ringClass: 'ring-yellow-400/40',
    glowStyle: 'rgba(250, 204, 21, 0.16)',
  },
  {
    belt: 'Green',
    korean: 'Chorok Ti',
    hangul: '초록띠',
    meaning: 'Plant growth — skills developing',
    kidMeaning: 'A green shoot breaking through rock toward light',
    episodeCount: 3,
    hex: '#22C55E',
    badgeClass: 'bg-emerald-400/15 text-emerald-200 border-emerald-400/45',
    ringClass: 'ring-emerald-400/40',
    glowStyle: 'rgba(34, 197, 94, 0.16)',
  },
  {
    belt: 'Blue',
    korean: 'Paran Ti',
    hangul: '파란띠',
    meaning: 'Heaven — tree maturing tall',
    kidMeaning: 'Growing tall and reaching for the big blue sky',
    episodeCount: 3,
    hex: '#38BDF8',
    badgeClass: 'bg-sky-400/15 text-sky-200 border-sky-400/45',
    ringClass: 'ring-sky-400/40',
    glowStyle: 'rgba(56, 189, 248, 0.16)',
  },
  {
    belt: 'Red',
    korean: 'Ppalgan Ti',
    hangul: '빨간띠',
    meaning: 'Danger — exercise self-control',
    kidMeaning: 'A glowing ember: powerful, careful, and in control',
    episodeCount: 3,
    hex: '#F43F5E',
    badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-500/45',
    ringClass: 'ring-rose-500/40',
    glowStyle: 'rgba(244, 63, 94, 0.18)',
  },
];

export const BELT_MAP: Record<BeltColor, BeltMeta> = Object.fromEntries(
  BELT_PROGRESSION.map((item) => [item.belt, item]),
) as Record<BeltColor, BeltMeta>;

export interface StageMeta {
  id: EpisodeStage;
  label: string;
  shortLabel: string;
  description: string;
  accentClass: string;
}

export const PIPELINE_STAGES: StageMeta[] = [
  {
    id: 'backlog',
    label: 'Backlog',
    shortLabel: 'Backlog',
    description: 'Slated in Season 1 arc, lore queued',
    accentClass: 'border-slate-600/60 text-slate-300',
  },
  {
    id: 'brief',
    label: 'Brief',
    shortLabel: 'Brief',
    description: 'Story Circle brief, tenet, Shield & Flower locked',
    accentClass: 'border-indigo-400/50 text-indigo-200',
  },
  {
    id: 'script',
    label: 'Script',
    shortLabel: 'Script',
    description: 'Dialogue, timing & SD lesson drafted',
    accentClass: 'border-sky-400/50 text-sky-200',
  },
  {
    id: 'storyboard',
    label: 'Storyboard',
    shortLabel: 'Board',
    description: 'Shot list, style frames & animatic test',
    accentClass: 'border-violet-400/50 text-violet-200',
  },
  {
    id: 'production',
    label: 'Production',
    shortLabel: 'Prod',
    description: 'Animation generation, voice, music & edit',
    accentClass: 'border-amber-400/50 text-amber-200',
  },
  {
    id: 'qa',
    label: 'QA & Safety',
    shortLabel: 'QA',
    description: 'Lore, ITF technique, MFK & red-line check',
    accentClass: 'border-orange-400/50 text-orange-200',
  },
  {
    id: 'approved',
    label: 'Approved',
    shortLabel: 'Approved',
    description: 'Signed off, banked & staged private',
    accentClass: 'border-emerald-400/50 text-emerald-200',
  },
  {
    id: 'published',
    label: 'Published',
    shortLabel: 'Live',
    description: 'Live on YouTube MFK + parent socials (4/4 gates required)',
    accentClass: 'border-amber-300/70 text-amber-100',
  },
];

export interface GateMeta {
  key: GateKey;
  label: string;
  shortLabel: string;
  owner: string;
  description: string;
}

export const HUMAN_GATES: GateMeta[] = [
  {
    key: 'script_approved',
    label: 'Script Approval',
    shortLabel: 'Script',
    owner: 'Randy + Cultural Advisor',
    description: 'Story pacing, lore accuracy, fictional cast, and sensitive-topic review.',
  },
  {
    key: 'instructor_signoff',
    label: 'ITF Instructor Sign-off',
    shortLabel: 'ITF Sign-off',
    owner: 'Qualified ITF Instructor (D4)',
    description: 'Technique accuracy and age-appropriate SD safety lesson approval.',
  },
  {
    key: 'kid_test',
    label: 'Kid Test',
    shortLabel: 'Kid Test',
    owner: 'Randy (observation notes only)',
    description: 'Test viewer laughed, stayed engaged, and remembered the lesson.',
  },
  {
    key: 'publish_approved',
    label: 'Publish Approval',
    shortLabel: 'Publish',
    owner: 'Randy (Final Owner)',
    description: 'Written publish sign-off, Made for Kids flag, AI disclosure & disclaimer.',
  },
];

export const EMPTY_GATES: EpisodeGates = {
  script_approved: false,
  instructor_signoff: false,
  kid_test: false,
  publish_approved: false,
};

export function normalizeGates(raw: unknown): EpisodeGates {
  if (!raw) return { ...EMPTY_GATES };
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ...EMPTY_GATES };
    }
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { ...EMPTY_GATES };
  }
  const obj = parsed as Record<string, unknown>;
  return {
    script_approved: Boolean(obj.script_approved),
    instructor_signoff: Boolean(obj.instructor_signoff),
    kid_test: Boolean(obj.kid_test),
    publish_approved: Boolean(obj.publish_approved),
  };
}

export function countPassedGates(gates: EpisodeGates): number {
  return HUMAN_GATES.reduce((acc, g) => acc + (gates[g.key] ? 1 : 0), 0);
}

export function getMissingGates(gates: EpisodeGates): GateMeta[] {
  return HUMAN_GATES.filter((g) => !gates[g.key]);
}

export function canPublishEpisode(gates: EpisodeGates): boolean {
  return (
    gates.script_approved &&
    gates.instructor_signoff &&
    gates.kid_test &&
    gates.publish_approved
  );
}

export interface StageTransitionResult {
  allowed: boolean;
  reason?: string;
  missingGates: GateMeta[];
}

/**
 * Enforces mandatory 4-gate rule: an episode CANNOT enter `published`
 * until all four Human Gates pass (script_approved, instructor_signoff,
 * kid_test, publish_approved).
 */
export function validateStageTransition(
  episode: Pick<EpisodeRecord, 'code' | 'stage' | 'gates'>,
  targetStage: EpisodeStage,
): StageTransitionResult {
  const gates = normalizeGates(episode.gates);
  const missing = getMissingGates(gates);

  if (targetStage === 'published' && !canPublishEpisode(gates)) {
    const names = missing.map((g) => g.label).join(', ');
    return {
      allowed: false,
      missingGates: missing,
      reason: `${episode.code} cannot move to Published until all 4 Human Gates pass. Missing: ${names}.`,
    };
  }

  return {
    allowed: true,
    missingGates: missing,
  };
}

/**
 * Toggles a human gate and preserves the strict invariant:
 * if an episode is currently `published` and any gate is unchecked,
 * it is automatically moved back to `approved`.
 */
export function applyGateToggle(
  episode: EpisodeRecord,
  gateKey: GateKey,
  nextValue: boolean,
): { episode: EpisodeRecord; demotedFromPublished: boolean } {
  const nextGates: EpisodeGates = {
    ...normalizeGates(episode.gates),
    [gateKey]: nextValue,
  };
  const demoted = episode.stage === 'published' && !canPublishEpisode(nextGates);
  return {
    episode: {
      ...episode,
      gates: nextGates,
      stage: demoted ? 'approved' : episode.stage,
    },
    demotedFromPublished: demoted,
  };
}

export interface ScriptMetrics {
  spokenWords: number;
  totalWords: number;
  sceneCount: number;
  estimatedSeconds: number;
  formattedRuntime: string;
}

/**
 * Estimates spoken runtime using the script-writing skill rule:
 * kids' content spoken English averages ~2.5 words/second.
 */
export function estimateScriptMetrics(scriptMd: string): ScriptMetrics {
  const lines = scriptMd.split('\n');
  let spokenWords = 0;
  let sceneCount = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^#{2,3}\s+SC\d+/i.test(line)) {
      sceneCount += 1;
      continue;
    }
    if (
      line.startsWith('#') ||
      line.startsWith('|') ||
      line.startsWith('---') ||
      line.startsWith('>') ||
      line.startsWith('- [') ||
      line.startsWith('[VISUAL]') ||
      line.startsWith('[SFX]') ||
      line.startsWith('[MUSIC]') ||
      line.startsWith('[TEXT]')
    ) {
      continue;
    }
    // Dialogue line format: CHARACTER (direction): spoken line
    const dialogueMatch = line.match(/^[A-Z0-9\s'/-]{2,}(?:\([^)]*\))?:\s*(.+)$/);
    if (dialogueMatch) {
      const cleaned = dialogueMatch[1].replace(/[*_`~]/g, '');
      const words = cleaned.split(/\s+/).filter(Boolean);
      spokenWords += words.length;
    }
  }

  const totalWords = scriptMd
    .replace(/[#|*_`>-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;

  // Add ~3s visual breathing room per scene + spoken duration at 2.5 wps
  const estimatedSeconds =
    spokenWords === 0 ? 0 : Math.round(spokenWords / 2.5 + sceneCount * 10);
  const mins = Math.floor(estimatedSeconds / 60);
  const secs = estimatedSeconds % 60;
  const formattedRuntime = `${mins}:${String(secs).padStart(2, '0')}`;

  return {
    spokenWords,
    totalWords,
    sceneCount,
    estimatedSeconds,
    formattedRuntime,
  };
}
