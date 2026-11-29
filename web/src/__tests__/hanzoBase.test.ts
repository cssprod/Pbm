import { describe, expect, it, vi } from 'vitest';
import {
  BASE_COLLECTIONS,
  HanzoBaseClient,
  HanzoBaseError,
} from '../lib/hanzoBase';
import { createSeedDataset } from '../data/seed';
import type { StudioDataset } from '../types/studio';

function createMockBaseServer() {
  const store: Record<string, Array<Record<string, unknown>>> = {
    [BASE_COLLECTIONS.episodes]: [],
    [BASE_COLLECTIONS.decisions]: [],
    [BASE_COLLECTIONS.lore]: [],
    [BASE_COLLECTIONS.ledger]: [],
  };
  let seq = 1;
  const authHeadersSeen: string[] = [];

  const fetchFn: typeof fetch = vi.fn(async (input, init) => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    if (headers.Authorization) {
      authHeadersSeen.push(headers.Authorization);
    }

    const match = url.match(/\/v1\/base\/collections\/([^/]+)\/records(?:\/([^/?]+))?/);
    if (!match) {
      return new Response('Not Found', { status: 404 });
    }
    const collection = match[1];
    const id = match[2];
    const table = store[collection];
    if (!table) {
      return new Response('Unknown collection', { status: 404 });
    }

    if (method === 'GET') {
      return new Response(
        JSON.stringify({
          page: 1,
          perPage: 200,
          totalItems: table.length,
          totalPages: 1,
          items: table,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const rec = { ...body, id: `rec_${seq++}` };
      table.push(rec);
      return new Response(JSON.stringify(rec), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (method === 'PATCH' && id) {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const idx = table.findIndex((r) => r.id === id);
      if (idx === -1) return new Response('Not found', { status: 404 });
      table[idx] = { ...table[idx], ...body };
      return new Response(JSON.stringify(table[idx]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (method === 'DELETE' && id) {
      const idx = table.findIndex((r) => r.id === id);
      if (idx === -1) return new Response('Not found', { status: 404 });
      table.splice(idx, 1);
      return new Response(null, { status: 204 });
    }

    return new Response('Method Not Allowed', { status: 405 });
  });

  return { store, fetchFn, authHeadersSeen };
}

describe('HanzoBaseClient', () => {
  it('uses same-origin /v1/base/collections/{name}/records paths and Bearer token', async () => {
    const { fetchFn, authHeadersSeen } = createMockBaseServer();
    const client = new HanzoBaseClient({
      baseUrl: '',
      getToken: () => 'test-iam-jwt',
      fetchFn,
    });

    const ep = await client.saveEpisode({
      code: 'EP001',
      title: 'The Seed',
      belt: 'White',
      pattern: 'White Belt Meaning',
      tenet: 'Courtesy',
      safety_lesson: 'SD-01',
      stage: 'script',
      synopsis: 'Pilot',
      script_md: '# Pilot',
      gates: {
        script_approved: true,
        instructor_signoff: false,
        kid_test: false,
        publish_approved: false,
      },
      budget_cents: 120000,
      order_num: 1,
    });

    expect(ep.id).toBe('rec_1');
    expect(authHeadersSeen[0]).toBe('Bearer test-iam-jwt');
    expect(fetchFn).toHaveBeenCalledWith(
      '/v1/base/collections/pbm_episodes/records',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('hydrates gates returned as JSON strings by Hanzo Base', async () => {
    const { store, fetchFn } = createMockBaseServer();
    store[BASE_COLLECTIONS.episodes].push({
      id: 'rec_json_1',
      code: 'EP001',
      title: 'The Seed',
      belt: 'White',
      pattern: 'White Belt',
      tenet: 'Courtesy',
      safety_lesson: 'SD-01',
      stage: 'script',
      synopsis: 'Pilot',
      script_md: '',
      gates: JSON.stringify({
        script_approved: true,
        instructor_signoff: true,
        kid_test: false,
        publish_approved: false,
      }),
      budget_cents: 120000,
      order_num: 1,
    });

    const client = new HanzoBaseClient({ getToken: () => 'tok', fetchFn });
    const data = await client.loadStudioDataset();
    expect(data.episodes[0].gates).toEqual({
      script_approved: true,
      instructor_signoff: true,
      kid_test: false,
      publish_approved: false,
    });
  });

  it('syncs full Season 1 dataset idempotently without duplicating records on re-sync', async () => {
    const { store, fetchFn } = createMockBaseServer();
    const client = new HanzoBaseClient({ getToken: () => 'tok', fetchFn });
    const seed: StudioDataset = createSeedDataset();

    // First sync populates all 4 collections
    const first = await client.syncSeasonOne(seed);
    expect(first.report.episodes.created).toBe(16);
    expect(first.report.decisions.created).toBe(10);
    expect(first.report.lore.created).toBe(seed.lore.length);
    expect(first.report.ledger.created).toBe(seed.ledger.length);
    expect(store[BASE_COLLECTIONS.episodes]).toHaveLength(16);
    expect(store[BASE_COLLECTIONS.decisions]).toHaveLength(10);

    // Mutate D2 live in Base, then re-run sync — existing live edit must be preserved!
    const d2 = first.dataset.decisions.find((d) => d.code === 'D2')!;
    await client.saveDecision({
      ...d2,
      decision: 'Locked: The Flowering Warrior Knights',
      status: 'decided',
      decided_by: 'Randy',
    });

    const second = await client.syncSeasonOne(seed);
    expect(second.report.episodes.created).toBe(0);
    expect(second.report.episodes.skipped).toBe(16);
    expect(second.report.decisions.created).toBe(0);
    expect(second.report.decisions.skipped).toBe(10);
    expect(second.report.lore.created).toBe(0);
    expect(second.report.ledger.created).toBe(0);

    const d2After = second.dataset.decisions.find((d) => d.code === 'D2')!;
    expect(d2After.status).toBe('decided');
    expect(d2After.decision).toBe('Locked: The Flowering Warrior Knights');
  });

  it('throws typed HanzoBaseError on non-2xx API errors', async () => {
    const errorFetch: typeof fetch = vi.fn(async () => new Response('Unauthorized', { status: 401 }));
    const client = new HanzoBaseClient({ getToken: () => null, fetchFn: errorFetch });
    await expect(client.listRecords(BASE_COLLECTIONS.episodes)).rejects.toBeInstanceOf(
      HanzoBaseError,
    );
  });
});
