import { recipes } from './data';
import type { DemoTier, SelectionRecord, SelectionSource } from './flow';

export const SELECTION_HISTORY_PREFIX = 'whatthecook.selection-history.v1.';
const PREMIUM_HISTORY_PREFIX = 'whatthecook.premium.selection-history.v1.';
const ACCOUNT_KEY = 'whatthecook.demo-account.v1';
const PREMIUM_START_KEY = 'whatthecook.premium.sample-start.v1';

export function historyPrefix(tier: DemoTier) {
  return tier === 'premium' ? PREMIUM_HISTORY_PREFIX : SELECTION_HISTORY_PREFIX;
}

type HistoryStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

const recipeIds = new Set(recipes.map(recipe => recipe.id));
const selectionSources = new Set<string>(['discovery', 'recovery', 'hub', 'side', 'loved-food']);
let writerId: string | undefined;
let sequence = 0;

function browserStorage(): HistoryStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function validRecord(value: unknown, id: string): SelectionRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.recipeId !== 'string' || !recipeIds.has(record.recipeId)) return null;
  if (typeof record.source !== 'string' || !selectionSources.has(record.source)) return null;
  if (typeof record.selectedAt !== 'string') return null;
  const timestamp = new Date(record.selectedAt);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== record.selectedAt) return null;
  const selection: SelectionRecord = { id, recipeId: record.recipeId, selectedAt: record.selectedAt, source: record.source as SelectionSource };
  if (record.source === 'side' && typeof record.mainRecipeId === 'string' && recipeIds.has(record.mainRecipeId)) {
    selection.mainRecipeId = record.mainRecipeId;
  }
  return selection;
}

export function newSelectionId(): string {
  if (!writerId) {
    const randomId = globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    writerId = `${Date.now().toString(36)}-${randomId}`;
  }
  sequence += 1;
  return `${writerId}.${sequence.toString(36).padStart(10, '0')}`;
}

/** Read supported records without modifying malformed, unsupported, or unrelated storage. */
export function loadSelectionHistory(storage: HistoryStorage | null = browserStorage(), tier: DemoTier = 'free'): SelectionRecord[] {
  if (!storage) return [];
  const entries: SelectionRecord[] = [];
  const prefix = historyPrefix(tier);
  try {
    const count = storage.length;
    for (let index = 0; index < count; index += 1) {
      try {
        const key = storage.key(index);
        if (!key?.startsWith(prefix)) continue;
        const value = storage.getItem(key);
        if (value === null) continue;
        const record = validRecord(JSON.parse(value), key.slice(prefix.length));
        if (record) entries.push(record);
      } catch {
        // An unreadable entry must not prevent access to the rest of the history.
      }
    }
  } catch {
    // Storage access can be unavailable in restricted browser contexts.
  }
  return entries.sort(bySelectionTime);
}

function bySelectionTime(a: SelectionRecord, b: SelectionRecord) {
  return Date.parse(a.selectedAt) - Date.parse(b.selectedAt) || a.id.localeCompare(b.id);
}

/** Save each choice under its own key so concurrent tabs cannot replace each other's history. */
export function saveSelection(record: SelectionRecord, storage: HistoryStorage | null = browserStorage(), tier: DemoTier = 'free'): boolean {
  if (!storage || !validRecord(record, record.id)) return false;
  const { id, ...details } = record;
  const key = historyPrefix(tier) + id;
  try {
    storage.setItem(key, JSON.stringify(details));
    return true;
  } catch {
    return false;
  }
}

export function deleteSavedSelection(id: string, storage: HistoryStorage | null = browserStorage(), tier: DemoTier = 'free'): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(historyPrefix(tier) + id);
    return true;
  } catch {
    return false;
  }
}

// Each row is an occurrence in the sample cook's history, relative to the first Premium visit.
const samplePicks = [
  { recipeId: 'tomato-pasta', hoursAgo: 136 },
  { recipeId: 'beef-ragu', hoursAgo: 119 },
  { recipeId: 'tomato-pasta', hoursAgo: 104 },
  { recipeId: 'beef-ragu', hoursAgo: 95 },
  { recipeId: 'tomato-pasta', hoursAgo: 80 },
  { recipeId: 'mushroom-rice', hoursAgo: 55 },
  { recipeId: 'tomato-pasta', hoursAgo: 32 },
  { recipeId: 'beef-ragu', hoursAgo: 23 },
  { recipeId: 'tomato-pasta', hoursAgo: 8 },
];

export function createDemoAccountStore(storage: HistoryStorage | null = browserStorage(), now = Date.now) {
  let activeTier: DemoTier = 'free';
  try {
    if (storage?.getItem(ACCOUNT_KEY) === 'premium') activeTier = 'premium';
  } catch {
    storage = null;
  }
  const unsaved: Record<DemoTier, Map<string, SelectionRecord>> = { free: new Map(), premium: new Map() };
  const removedSamples = new Set<string>();
  let firstVisit: number | undefined;

  function sampleSelections(): SelectionRecord[] {
    if (firstVisit === undefined) {
      firstVisit = now();
      try {
        const saved = storage?.getItem(PREMIUM_START_KEY);
        const timestamp = saved ? Date.parse(saved) : NaN;
        if (Number.isFinite(timestamp)) firstVisit = timestamp;
        else storage?.setItem(PREMIUM_START_KEY, new Date(firstVisit).toISOString());
      } catch {
        // The session's first visit still anchors the sample dates if storage is unavailable.
      }
    }
    const entries: SelectionRecord[] = [];
    for (const [index, sample] of samplePicks.entries()) {
      const id = `sample-pick-${index + 1}`;
      if (removedSamples.has(id)) continue;
      try {
        if (storage?.getItem(PREMIUM_HISTORY_PREFIX + id) === 'null') continue;
      } catch {
        // The remaining sample picks are still available when a key cannot be read.
      }
      entries.push({ id, recipeId: sample.recipeId, source: 'discovery',
        selectedAt: new Date(firstVisit - sample.hoursAgo * 3_600_000).toISOString() });
    }
    return entries;
  }

  return {
    get tier() { return activeTier; },
    switchTier(tier: DemoTier) {
      activeTier = tier;
      try { storage?.setItem(ACCOUNT_KEY, tier); } catch { /* Keep the choice for this session. */ }
    },
    read(tier: DemoTier) {
      const samples = tier === 'premium' ? sampleSelections() : [];
      return [...samples, ...loadSelectionHistory(storage, tier), ...unsaved[tier].values()].sort(bySelectionTime);
    },
    save(tier: DemoTier, record: SelectionRecord) {
      if (!saveSelection(record, storage, tier)) unsaved[tier].set(record.id, record);
    },
    remove(tier: DemoTier, id: string) {
      if (unsaved[tier].delete(id)) return true;
      if (tier === 'premium' && id.startsWith('sample-pick-')) {
        try {
          // A separate marker for each sample preserves deletions made in other tabs.
          storage?.setItem(PREMIUM_HISTORY_PREFIX + id, 'null');
          removedSamples.add(id);
          return true;
        } catch {
          return false;
        }
      }
      return deleteSavedSelection(id, storage, tier);
    },
  };
}
