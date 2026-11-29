import type { EpisodeRecord, LoreRecord } from '../types/studio';

export const HANZO_AI_ENDPOINT = 'https://api.hanzo.ai/v1/chat/completions';
export const HANZO_AI_MODEL = 'enso-auto';

export type AiDraftPreset = 'brief' | 'script' | 'storyboard' | 'qa' | 'custom';

export interface AiDraftRequest {
  preset: AiDraftPreset;
  episode: EpisodeRecord;
  relevantLore: LoreRecord[];
  customInstruction?: string;
  accessToken: string;
  fetchFn?: typeof fetch;
}

export function buildGroundedSystemPrompt(episode: EpisodeRecord, relevantLore: LoreRecord[]): string {
  const loreBlock = relevantLore
    .slice(0, 6)
    .map(
      (item) =>
        `- [${item.category.toUpperCase()}${item.verified ? '' : ' — VERIFY'}] ${item.title}: ${item.summary}`,
    )
    .join('\n');

  return [
    'You are the showrunner and script writer for "The Flowering Warrior Knights", a kids (ages 6-10) anime-style animated series about ITF Taekwon-Do.',
    '',
    'SERIES CANON:',
    '- Frame: Five fictional boys finish every training session by sitting in the Story Circle around their ageless Korean Grandmaster (9th-dan Saseong), who strikes a brass bowl by a garden stone basin and tells them legends of Korea, belts, and ITF patterns.',
    '- Cast (100% fictional): Kai (8, drums/beatboxing, Body Shield), Bo (3.5, Kai’s little brother, finger-painting/clay monsters/loud singing, Heart Shield), Leo (6, drawing comics, Mind Shield), Jun (6, breakdancing/rhyming, Body Shield), Theo (5, cardboard/tape inventing, Mind Shield), plus the warm, mischievous Grandmaster (bamboo flute, calligraphy).',
    '- Formula: One Tenet + one Belt/Pattern meaning + one Three Shields Safety Lesson + one Flower (art) moment + one real-world Ripple that lights the Ripple Map.',
    '- Non-negotiable child-safety rules: NO graphic violence, NO hitting to solve disagreements, NO copyable dangerous stunts, NO frightening body-safety content, NO real children’s details, NO ITF organization crests, NO political/North-South topics, mark any unverified lore fact with [VERIFY].',
    '- Dialogue rules: Short punchy sentences (<=12 words), laugh every ~30 seconds, Korean terms explained on first use, format with [VISUAL], [SFX], [MUSIC], [TEXT], and CHARACTER (direction): line.',
    '',
    `CURRENT EPISODE: ${episode.code} "${episode.title}"`,
    `- Belt: ${episode.belt} Belt | Pattern/Subject: ${episode.pattern}`,
    `- Tenet: ${episode.tenet} | Safety Lesson: ${episode.safety_lesson}`,
    `- Synopsis: ${episode.synopsis}`,
    '',
    'VERIFIED ITF LORE CONTEXT:',
    loreBlock || '- Refer strictly to verified ITF Taekwon-Do references; mark unknowns [VERIFY].',
  ].join('\n');
}

export function buildPresetUserPrompt(
  preset: AiDraftPreset,
  episode: EpisodeRecord,
  customInstruction?: string,
): string {
  switch (preset) {
    case 'brief':
      return `Write a complete Story Circle v2 Episode Brief in Markdown for ${episode.code} "${episode.title}" (${episode.belt} Belt, ${episode.pattern}, Tenet: ${episode.tenet}, Safety: ${episode.safety_lesson}). Include Belt/Pattern kid meaning, Real-World Problem, Imagined Legend roles for all 5 boys, The Gloom's whisper & winning tenet choice, Real-World Ripple, Grandmaster's Fact, Cold Open hook, and 3 vertical shorts ideas.`;
    case 'script':
      return `Draft a production-ready 4:30 Markdown script for ${episode.code} "${episode.title}" using scene headers (SC01..SC09), [VISUAL], [SFX], [MUSIC], [TEXT], dialogue <=12 words, the Story Circle brass bowl transition, an art moment for each boy, the full 6-part ${episode.safety_lesson} Safety Lesson with disclaimer and Student Oath line ("I shall never misuse Taekwon-Do"), a Korean pronunciation guide, and Human-Gate sign-off checkboxes.`;
    case 'storyboard':
      return `Create a shot-by-shot Storyboard Beat Sheet table in Markdown for ${episode.code} "${episode.title}" covering SC01–SC09. For each shot include Shot #, Timecode, Visual Style (Real Dojang vs Painterly Ink/Comic/Rhythm Legend), Camera/Action, Audio/SFX, and Safe-to-Copy notes.`;
    case 'qa':
      return `Run a strict Child-Safety & ITF Lore QA Audit on the current script draft for ${episode.code} "${episode.title}". Check: (1) lore accuracy & any [VERIFY] flags, (2) tenet shown via kid choice not lecture, (3) dialogue <=12 words & laugh cadence, (4) ${episode.safety_lesson} 6-part safety structure & disclaimer, (5) zero child-safety red-line violations. Return a PASS / PASS WITH NOTES / FAIL checklist with specific line-level fixes.\n\nCURRENT DRAFT:\n${episode.script_md || '(No script drafted yet — evaluate synopsis and provide pre-script guardrails.)'}`;
    case 'custom':
    default:
      return `${customInstruction?.trim() || 'Refine and strengthen the current episode draft while staying faithful to ITF lore and child safety rules.'}\n\nCURRENT DRAFT:\n${episode.script_md || '(Empty draft)'}`;
  }
}

export async function runHanzoAiDraft(req: AiDraftRequest): Promise<string> {
  const fetchFn = req.fetchFn ?? fetch;
  const systemPrompt = buildGroundedSystemPrompt(req.episode, req.relevantLore);
  const userPrompt = buildPresetUserPrompt(req.preset, req.episode, req.customInstruction);

  const resp = await fetchFn(HANZO_AI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${req.accessToken}`,
    },
    body: JSON.stringify({
      model: HANZO_AI_MODEL,
      temperature: req.preset === 'qa' ? 0.2 : 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(
      `Hanzo AI request failed (${resp.status})${errText ? `: ${errText.slice(0, 200)}` : ''}`,
    );
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Hanzo AI returned an empty response.');
  }
  return content;
}
