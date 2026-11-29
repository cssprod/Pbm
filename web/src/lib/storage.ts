import type { StudioDataset } from '../types/studio';
import { normalizeGates } from './pipeline';

const PREVIEW_STORAGE_KEY = 'pbm_studio_preview_dataset_v1';

export function loadPreviewDataset(fallback: StudioDataset): StudioDataset {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudioDataset>;
    if (
      !Array.isArray(parsed.episodes) ||
      parsed.episodes.length === 0 ||
      !Array.isArray(parsed.decisions) ||
      !Array.isArray(parsed.lore) ||
      !Array.isArray(parsed.ledger)
    ) {
      return fallback;
    }
    return {
      episodes: parsed.episodes.map((ep) => ({
        ...ep,
        gates: normalizeGates(ep.gates),
      })),
      decisions: parsed.decisions,
      lore: parsed.lore,
      ledger: parsed.ledger,
    };
  } catch {
    return fallback;
  }
}

export function savePreviewDataset(dataset: StudioDataset): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(dataset));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

export function clearPreviewDataset(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PREVIEW_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
