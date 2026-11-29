import type {
  DecisionRecord,
  EpisodeRecord,
  LedgerRecord,
  LoreRecord,
  StudioDataset,
} from '../types/studio';
import { normalizeGates } from './pipeline';

export const BASE_COLLECTIONS = {
  episodes: 'pbm_episodes',
  decisions: 'pbm_decisions',
  lore: 'pbm_lore',
  ledger: 'pbm_ledger',
} as const;

export type BaseCollectionName = (typeof BASE_COLLECTIONS)[keyof typeof BASE_COLLECTIONS];

export interface BaseListResponse<T> {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
}

export interface HanzoBaseClientOptions {
  /** Leave empty ('') for same-origin `/v1/base/collections/{name}/records` on *.hanzo.app */
  baseUrl?: string;
  getToken: () => string | null;
  fetchFn?: typeof fetch;
}

export class HanzoBaseError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(message: string, status: number, body = '') {
    super(message);
    this.name = 'HanzoBaseError';
    this.status = status;
    this.body = body;
  }
}

export interface CollectionSyncCounts {
  created: number;
  updated: number;
  skipped: number;
}

export interface SeasonSyncReport {
  episodes: CollectionSyncCounts;
  decisions: CollectionSyncCounts;
  lore: CollectionSyncCounts;
  ledger: CollectionSyncCounts;
}

export function ledgerCompositeKey(row: Pick<LedgerRecord, 'entry_date' | 'episode_code' | 'vendor' | 'description' | 'amount_cents'>): string {
  return [
    row.entry_date,
    row.episode_code,
    row.vendor.trim().toLowerCase(),
    row.description.trim().toLowerCase(),
    String(row.amount_cents),
  ].join('|');
}

function hydrateEpisode(raw: EpisodeRecord): EpisodeRecord {
  return {
    ...raw,
    gates: normalizeGates(raw.gates),
    budget_cents: Number(raw.budget_cents ?? 0),
    order_num: Number(raw.order_num ?? 0),
  };
}

function hydrateLedger(raw: LedgerRecord): LedgerRecord {
  return {
    ...raw,
    amount_cents: Number(raw.amount_cents ?? 0),
  };
}

export class HanzoBaseClient {
  private readonly baseUrl: string;
  private readonly getToken: () => string | null;
  private readonly fetchFn: typeof fetch;

  constructor(options: HanzoBaseClientOptions) {
    this.baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');
    this.getToken = options.getToken;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  private buildUrl(collection: BaseCollectionName, recordId?: string, query?: Record<string, string | number>): string {
    const suffix = recordId ? `/${encodeURIComponent(recordId)}` : '';
    const path = `${this.baseUrl}/v1/base/collections/${collection}/records${suffix}`;
    if (!query) return path;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      params.set(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
  }

  private buildHeaders(hasJsonBody = false): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (hasJsonBody) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  private async request<T>(url: string, init: RequestInit): Promise<T> {
    const resp = await this.fetchFn(url, init);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new HanzoBaseError(
        `Hanzo Base request failed (${resp.status}) for ${url}`,
        resp.status,
        text,
      );
    }
    if (resp.status === 204) {
      return undefined as T;
    }
    return (await resp.json()) as T;
  }

  async listRecords<T>(
    collection: BaseCollectionName,
    options?: { perPage?: number; page?: number; sort?: string },
  ): Promise<T[]> {
    const query: Record<string, string | number> = {
      perPage: options?.perPage ?? 200,
      page: options?.page ?? 1,
    };
    if (options?.sort) {
      query.sort = options.sort;
    }
    const url = this.buildUrl(collection, undefined, query);
    const data = await this.request<BaseListResponse<T> | T[]>(url, {
      method: 'GET',
      headers: this.buildHeaders(false),
    });
    if (Array.isArray(data)) return data;
    return Array.isArray(data?.items) ? data.items : [];
  }

  async createRecord<T>(collection: BaseCollectionName, payload: Record<string, unknown>): Promise<T> {
    const url = this.buildUrl(collection);
    return this.request<T>(url, {
      method: 'POST',
      headers: this.buildHeaders(true),
      body: JSON.stringify(payload),
    });
  }

  async updateRecord<T>(
    collection: BaseCollectionName,
    id: string,
    payload: Record<string, unknown>,
  ): Promise<T> {
    const url = this.buildUrl(collection, id);
    return this.request<T>(url, {
      method: 'PATCH',
      headers: this.buildHeaders(true),
      body: JSON.stringify(payload),
    });
  }

  async deleteRecord(collection: BaseCollectionName, id: string): Promise<void> {
    const url = this.buildUrl(collection, id);
    await this.request<void>(url, {
      method: 'DELETE',
      headers: this.buildHeaders(false),
    });
  }

  async loadStudioDataset(): Promise<StudioDataset> {
    const [episodesRaw, decisions, lore, ledgerRaw] = await Promise.all([
      this.listRecords<EpisodeRecord>(BASE_COLLECTIONS.episodes, { perPage: 100, sort: 'order_num' }),
      this.listRecords<DecisionRecord>(BASE_COLLECTIONS.decisions, { perPage: 100 }),
      this.listRecords<LoreRecord>(BASE_COLLECTIONS.lore, { perPage: 200 }),
      this.listRecords<LedgerRecord>(BASE_COLLECTIONS.ledger, { perPage: 500 }),
    ]);

    const episodes = episodesRaw
      .map(hydrateEpisode)
      .sort((a, b) => a.order_num - b.order_num || a.code.localeCompare(b.code));
    const sortedDecisions = [...decisions].sort((a, b) => {
      const na = Number(a.code.replace(/\D+/g, '')) || 0;
      const nb = Number(b.code.replace(/\D+/g, '')) || 0;
      return na - nb;
    });
    const ledger = ledgerRaw
      .map(hydrateLedger)
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date));

    return {
      episodes,
      decisions: sortedDecisions,
      lore,
      ledger,
    };
  }

  async saveEpisode(ep: EpisodeRecord): Promise<EpisodeRecord> {
    const payload = {
      code: ep.code,
      title: ep.title,
      belt: ep.belt,
      pattern: ep.pattern,
      tenet: ep.tenet,
      safety_lesson: ep.safety_lesson,
      stage: ep.stage,
      synopsis: ep.synopsis,
      script_md: ep.script_md,
      gates: normalizeGates(ep.gates),
      budget_cents: Math.round(ep.budget_cents),
      order_num: ep.order_num,
    };
    const saved = ep.id
      ? await this.updateRecord<EpisodeRecord>(BASE_COLLECTIONS.episodes, ep.id, payload)
      : await this.createRecord<EpisodeRecord>(BASE_COLLECTIONS.episodes, payload);
    return hydrateEpisode(saved);
  }

  async saveDecision(decision: DecisionRecord): Promise<DecisionRecord> {
    const payload = {
      code: decision.code,
      topic: decision.topic,
      options: decision.options,
      recommendation: decision.recommendation,
      decision: decision.decision,
      status: decision.status,
      decided_by: decision.decided_by,
    };
    return decision.id
      ? this.updateRecord<DecisionRecord>(BASE_COLLECTIONS.decisions, decision.id, payload)
      : this.createRecord<DecisionRecord>(BASE_COLLECTIONS.decisions, payload);
  }

  async saveLore(lore: LoreRecord): Promise<LoreRecord> {
    const payload = {
      slug: lore.slug,
      category: lore.category,
      title: lore.title,
      summary: lore.summary,
      body_md: lore.body_md,
      verified: Boolean(lore.verified),
    };
    return lore.id
      ? this.updateRecord<LoreRecord>(BASE_COLLECTIONS.lore, lore.id, payload)
      : this.createRecord<LoreRecord>(BASE_COLLECTIONS.lore, payload);
  }

  async saveLedgerEntry(entry: LedgerRecord): Promise<LedgerRecord> {
    const payload = {
      entry_date: entry.entry_date,
      episode_code: entry.episode_code,
      category: entry.category,
      vendor: entry.vendor,
      description: entry.description,
      amount_cents: Math.round(entry.amount_cents),
      status: entry.status,
    };
    const saved = entry.id
      ? await this.updateRecord<LedgerRecord>(BASE_COLLECTIONS.ledger, entry.id, payload)
      : await this.createRecord<LedgerRecord>(BASE_COLLECTIONS.ledger, payload);
    return hydrateLedger(saved);
  }

  async deleteLedgerEntry(id: string): Promise<void> {
    await this.deleteRecord(BASE_COLLECTIONS.ledger, id);
  }

  /**
   * Idempotently syncs Season 1 seed data to Hanzo Base without duplicating
   * existing records or overwriting live edits unless `overwriteExisting` is true.
   */
  async syncSeasonOne(
    seed: StudioDataset,
    options?: {
      overwriteExisting?: boolean;
      onProgress?: (status: string) => void;
    },
  ): Promise<{ report: SeasonSyncReport; dataset: StudioDataset }> {
    const overwrite = Boolean(options?.overwriteExisting);
    const existing = await this.loadStudioDataset();

    const report: SeasonSyncReport = {
      episodes: { created: 0, updated: 0, skipped: 0 },
      decisions: { created: 0, updated: 0, skipped: 0 },
      lore: { created: 0, updated: 0, skipped: 0 },
      ledger: { created: 0, updated: 0, skipped: 0 },
    };

    // 1. Episodes keyed by `code`
    options?.onProgress?.('Syncing Season 1 episodes (EP001–EP016)...');
    const epByCode = new Map(existing.episodes.map((e) => [e.code, e]));
    for (const ep of seed.episodes) {
      const match = epByCode.get(ep.code);
      if (!match) {
        await this.saveEpisode({ ...ep, id: undefined });
        report.episodes.created += 1;
      } else if (overwrite && match.id) {
        await this.saveEpisode({ ...ep, id: match.id });
        report.episodes.updated += 1;
      } else {
        report.episodes.skipped += 1;
      }
    }

    // 2. Decisions keyed by `code`
    options?.onProgress?.('Syncing Decisions Hub (D1–D10)...');
    const decByCode = new Map(existing.decisions.map((d) => [d.code, d]));
    for (const dec of seed.decisions) {
      const match = decByCode.get(dec.code);
      if (!match) {
        await this.saveDecision({ ...dec, id: undefined });
        report.decisions.created += 1;
      } else if (overwrite && match.id) {
        await this.saveDecision({ ...dec, id: match.id });
        report.decisions.updated += 1;
      } else {
        report.decisions.skipped += 1;
      }
    }

    // 3. Lore keyed by `slug`
    options?.onProgress?.('Syncing ITF Lore & Safety Bible...');
    const loreBySlug = new Map(existing.lore.map((l) => [l.slug, l]));
    for (const item of seed.lore) {
      const match = loreBySlug.get(item.slug);
      if (!match) {
        await this.saveLore({ ...item, id: undefined });
        report.lore.created += 1;
      } else if (overwrite && match.id) {
        await this.saveLore({ ...item, id: match.id });
        report.lore.updated += 1;
      } else {
        report.lore.skipped += 1;
      }
    }

    // 4. Ledger keyed by composite fingerprint
    options?.onProgress?.('Syncing Production Ledger...');
    const ledgerByKey = new Map(existing.ledger.map((r) => [ledgerCompositeKey(r), r]));
    for (const row of seed.ledger) {
      const key = ledgerCompositeKey(row);
      const match = ledgerByKey.get(key);
      if (!match) {
        await this.saveLedgerEntry({ ...row, id: undefined });
        report.ledger.created += 1;
      } else {
        report.ledger.skipped += 1;
      }
    }

    options?.onProgress?.('Reloading live Season 1 dataset...');
    const dataset = await this.loadStudioDataset();
    return { report, dataset };
  }
}
