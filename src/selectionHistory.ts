import { recipes } from './data';
import type { SelectionRecord, SelectionSource } from './flow';

export const SELECTION_HISTORY_PREFIX = 'whatthecook.selection-history.v1.';

type HistoryStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem'>;

const recipeIds = new Set(recipes.map(recipe => recipe.id));
const selectionSources = new Set<string>(['discovery', 'recovery', 'hub', 'side']);
let writerId: string | undefined;
let sequence = 0;

function browserStorage(): HistoryStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function validRecord(value: unknown): SelectionRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.recipeId !== 'string' || !recipeIds.has(record.recipeId)) return null;
  if (typeof record.source !== 'string' || !selectionSources.has(record.source)) return null;
  if (typeof record.selectedAt !== 'string') return null;
  const timestamp = new Date(record.selectedAt);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== record.selectedAt) return null;
  return { recipeId: record.recipeId, selectedAt: record.selectedAt, source: record.source as SelectionSource };
}

function nextStorageKey(): string {
  if (!writerId) {
    const randomId = globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    writerId = `${Date.now().toString(36)}-${randomId}`;
  }
  sequence += 1;
  return `${SELECTION_HISTORY_PREFIX}${writerId}.${sequence.toString(36).padStart(10, '0')}`;
}

/** Read supported records without modifying malformed, unsupported, or unrelated storage. */
export function loadSelectionHistory(storage: HistoryStorage | null = browserStorage()): SelectionRecord[] {
  if (!storage) return [];
  const entries: { key: string; record: SelectionRecord }[] = [];
  try {
    const count = storage.length;
    for (let index = 0; index < count; index += 1) {
      try {
        const key = storage.key(index);
        if (!key?.startsWith(SELECTION_HISTORY_PREFIX)) continue;
        const value = storage.getItem(key);
        if (value === null) continue;
        const record = validRecord(JSON.parse(value));
        if (record) entries.push({ key, record });
      } catch {
        // An unreadable entry must not prevent access to the rest of the history.
      }
    }
  } catch {
    // Storage access can be unavailable in restricted browser contexts.
  }
  return entries.sort((a, b) =>
    Date.parse(a.record.selectedAt) - Date.parse(b.record.selectedAt) || a.key.localeCompare(b.key),
  ).map(entry => entry.record);
}

/** Append only newly committed selections; unique keys avoid cross-tab snapshot overwrites. */
export function appendSelectionHistory(records: readonly SelectionRecord[], storage: HistoryStorage | null = browserStorage()): boolean {
  if (records.length === 0) return true;
  if (!storage) return false;
  let savedAll = true;
  for (const value of records) {
    const record = validRecord(value);
    if (!record) {
      savedAll = false;
      continue;
    }
    try {
      let key = nextStorageKey();
      while (storage.getItem(key) !== null) key = nextStorageKey();
      storage.setItem(key, JSON.stringify(record));
    } catch {
      // The caller retains these selections in memory if persistence is unavailable.
      savedAll = false;
    }
  }
  return savedAll;
}
