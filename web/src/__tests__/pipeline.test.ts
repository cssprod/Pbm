import { describe, expect, it } from 'vitest';
import {
  BELT_PROGRESSION,
  EMPTY_GATES,
  HUMAN_GATES,
  PIPELINE_STAGES,
  applyGateToggle,
  canPublishEpisode,
  countPassedGates,
  estimateScriptMetrics,
  normalizeGates,
  validateStageTransition,
} from '../lib/pipeline';
import { SEED_EPISODES } from '../data/seed';

describe('Pipeline Human-Gate Enforcement', () => {
  const baseEpisode = {
    ...SEED_EPISODES[0],
    gates: { ...EMPTY_GATES },
  };

  it('defines all 8 production stages and 4 mandatory human gates', () => {
    expect(PIPELINE_STAGES.map((s) => s.id)).toEqual([
      'backlog',
      'brief',
      'script',
      'storyboard',
      'production',
      'qa',
      'approved',
      'published',
    ]);
    expect(HUMAN_GATES.map((g) => g.key)).toEqual([
      'script_approved',
      'instructor_signoff',
      'kid_test',
      'publish_approved',
    ]);
  });

  it('blocks transition to published when 0/4 gates pass', () => {
    const res = validateStageTransition(baseEpisode, 'published');
    expect(res.allowed).toBe(false);
    expect(res.missingGates).toHaveLength(4);
    expect(res.reason).toContain('EP001');
    expect(res.reason).toContain('Script Approval');
    expect(res.reason).toContain('ITF Instructor Sign-off');
    expect(res.reason).toContain('Kid Test');
    expect(res.reason).toContain('Publish Approval');
  });

  it('blocks transition to published when any single gate is missing (3/4)', () => {
    const partialGates = {
      script_approved: true,
      instructor_signoff: true,
      kid_test: false,
      publish_approved: true,
    };
    expect(canPublishEpisode(partialGates)).toBe(false);
    expect(countPassedGates(partialGates)).toBe(3);

    const res = validateStageTransition({ ...baseEpisode, gates: partialGates }, 'published');
    expect(res.allowed).toBe(false);
    expect(res.missingGates.map((g) => g.key)).toEqual(['kid_test']);
  });

  it('allows transition to published ONLY when all 4 gates pass', () => {
    const allPassed = {
      script_approved: true,
      instructor_signoff: true,
      kid_test: true,
      publish_approved: true,
    };
    expect(canPublishEpisode(allPassed)).toBe(true);
    const res = validateStageTransition({ ...baseEpisode, gates: allPassed }, 'published');
    expect(res.allowed).toBe(true);
    expect(res.missingGates).toHaveLength(0);
  });

  it('allows advancing through non-published stages before all 4 gates pass', () => {
    for (const stage of ['backlog', 'brief', 'script', 'storyboard', 'production', 'qa', 'approved'] as const) {
      const res = validateStageTransition(baseEpisode, stage);
      expect(res.allowed).toBe(true);
    }
  });

  it('demotes a published episode back to approved if any mandatory gate is revoked', () => {
    const publishedEp = {
      ...baseEpisode,
      stage: 'published' as const,
      gates: {
        script_approved: true,
        instructor_signoff: true,
        kid_test: true,
        publish_approved: true,
      },
    };
    const { episode: updated, demotedFromPublished } = applyGateToggle(
      publishedEp,
      'instructor_signoff',
      false,
    );
    expect(demotedFromPublished).toBe(true);
    expect(updated.stage).toBe('approved');
    expect(updated.gates.instructor_signoff).toBe(false);
  });

  it('normalizes gates safely from JSON strings, partial objects, or invalid input', () => {
    expect(
      normalizeGates('{"script_approved":true,"instructor_signoff":1,"kid_test":false}'),
    ).toEqual({
      script_approved: true,
      instructor_signoff: true,
      kid_test: false,
      publish_approved: false,
    });
    expect(normalizeGates('not-json')).toEqual(EMPTY_GATES);
    expect(normalizeGates(null)).toEqual(EMPTY_GATES);
  });

  it('sums belt progression counts to exactly 16 Season 1 episodes', () => {
    const total = BELT_PROGRESSION.reduce((sum, b) => sum + b.episodeCount, 0);
    expect(total).toBe(16);
  });

  it('estimates EP001 pilot script scene count and runtime accurately', () => {
    const metrics = estimateScriptMetrics(SEED_EPISODES[0].script_md);
    expect(metrics.sceneCount).toBe(9);
    expect(metrics.spokenWords).toBeGreaterThan(250);
    expect(metrics.estimatedSeconds).toBeGreaterThan(180);
    expect(metrics.estimatedSeconds).toBeLessThan(420);
  });
});
