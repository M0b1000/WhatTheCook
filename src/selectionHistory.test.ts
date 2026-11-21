import assert from 'node:assert/strict';
import test from 'node:test';
import type { SelectionRecord } from './flow';
import { createDemoAccountStore, deleteSavedSelection, loadSelectionHistory, newSelectionId, saveSelection, SELECTION_HISTORY_PREFIX } from './selectionHistory';
import { getDemoVarietyScore, getTopMeals } from './cookingStats';

class MemoryStorage {
  values = new Map<string, string>();
  writes: string[] = [];
  reverseEnumeration = false;

  get length() { return this.values.size; }
  key(index: number) {
    const keys = [...this.values.keys()];
    return (this.reverseEnumeration ? keys.reverse() : keys)[index] ?? null;
  }
  getItem(key: string) { return this.values.get(key) ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) {
    this.writes.push(key);
    this.values.set(key, value);
  }
}

const main: SelectionRecord = { id: newSelectionId(), recipeId: 'tomato-pasta', selectedAt: '2026-11-18T18:30:00.000Z', source: 'discovery' };
const side: SelectionRecord = { id: newSelectionId(), recipeId: 'crunchy-cucumber', selectedAt: '2026-11-18T18:31:00.000Z', source: 'side' };

test('selection history persists all commitment sources and loads chronologically', () => {
  const storage = new MemoryStorage();
  const records: SelectionRecord[] = [
    main,
    { id: newSelectionId(), recipeId: 'mushroom-rice', selectedAt: '2026-11-18T18:30:10.000Z', source: 'recovery' },
    { id: newSelectionId(), recipeId: 'mushroom-udon', selectedAt: '2026-11-18T18:30:20.000Z', source: 'hub' },
    side,
  ];
  for (const record of [...records].reverse()) assert.equal(saveSelection(record, storage), true);
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.equal(storage.writes.length, records.length);
});

test('repeat picks, identical timestamps, and side selections remain separate records', () => {
  const storage = new MemoryStorage();
  const records = [main, { ...main, id: newSelectionId() }, side, { ...side, id: newSelectionId() }];
  for (const record of records) assert.equal(saveSelection(record, storage), true);
  assert.equal(storage.length, 4);
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.equal(new Set(storage.writes).size, 4);
});

test('equal-time entries retain session insertion order regardless of storage enumeration order', () => {
  const storage = new MemoryStorage();
  const records: SelectionRecord[] = [main, { ...side, selectedAt: main.selectedAt }, { ...main, id: newSelectionId(), source: 'hub' }];
  for (const record of records) saveSelection(record, storage);
  storage.reverseEnumeration = true;
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.deepEqual(loadSelectionHistory(storage), records);
});

test('independent writers append without replacing histories loaded before another write', () => {
  const storage = new MemoryStorage();
  saveSelection(main, storage);
  const originalKey = storage.key(0)!;
  const originalValue = storage.getItem(originalKey);
  const firstTab = loadSelectionHistory(storage);
  const secondTab = loadSelectionHistory(storage);
  assert.deepEqual(firstTab, secondTab);

  const laterMain = { ...main, id: newSelectionId(), selectedAt: '2026-11-18T18:32:00.000Z' };
  saveSelection(side, storage);
  saveSelection(laterMain, storage);
  assert.deepEqual(loadSelectionHistory(storage), [main, side, laterMain]);
  assert.equal(storage.getItem(originalKey), originalValue);
  assert.equal(storage.writes.length, 3, 'Existing records are never rewritten.');
});

test('malformed, legacy-shaped, unsupported, and unrelated data is ignored without deletion', () => {
  const storage = new MemoryStorage();
  const values = [
    '{broken',
    JSON.stringify(null),
    JSON.stringify([main]),
    JSON.stringify({ version: 1, selections: [main] }),
    JSON.stringify({ ...main, recipeId: 'removed-recipe' }),
    JSON.stringify({ ...main, source: 'consumed' }),
    JSON.stringify({ ...main, selectedAt: 'yesterday' }),
    JSON.stringify({ ...main, selectedAt: '2026-02-30T18:30:00.000Z' }),
    JSON.stringify({ ...main, selectedAt: 123 }),
  ];
  values.forEach((value, index) => storage.values.set(`${SELECTION_HISTORY_PREFIX}invalid-${index}`, value));
  storage.values.set('whatthecook.selection-history.v0.legacy', JSON.stringify(main));
  storage.values.set('another-app', 'keep this');
  storage.values.set(`${SELECTION_HISTORY_PREFIX}valid`, JSON.stringify(main));
  const before = new Map(storage.values);

  assert.deepEqual(loadSelectionHistory(storage), [{ ...main, id: 'valid' }]);
  assert.deepEqual(storage.values, before);
  assert.deepEqual(storage.writes, []);
  saveSelection(side, storage);
  for (const [key, value] of before) assert.equal(storage.getItem(key), value);
});

test('unavailable storage falls back safely without modifying in-memory selections', () => {
  const records = [main, side];
  assert.deepEqual(loadSelectionHistory(null), []);
  assert.equal(saveSelection(main, null), false);
  assert.equal(deleteSavedSelection(main.id, null), false);
  const blocked = {
    get length(): number { throw new Error('Storage is blocked.'); },
    key(): string | null { throw new Error('Storage is blocked.'); },
    getItem(): string | null { throw new Error('Storage is blocked.'); },
    setItem(): void { throw new Error('Storage is blocked.'); },
    removeItem(): void { throw new Error('Storage is blocked.'); },
  };
  assert.deepEqual(loadSelectionHistory(blocked), []);
  assert.equal(saveSelection(main, blocked), false);
  assert.equal(deleteSavedSelection(main.id, blocked), false);
  assert.deepEqual(records, [main, side]);
});

test('one unreadable stored entry does not hide other valid history', () => {
  const storage = new MemoryStorage();
  storage.values.set(`${SELECTION_HISTORY_PREFIX}unreadable`, JSON.stringify(main));
  storage.values.set(`${SELECTION_HISTORY_PREFIX}readable`, JSON.stringify(side));
  const read = storage.getItem.bind(storage);
  storage.getItem = (key) => {
    if (key.endsWith('unreadable')) throw new Error('Cannot read this entry.');
    return read(key);
  };
  assert.deepEqual(loadSelectionHistory(storage), [{ ...side, id: 'readable' }]);
});

test('quota failures preserve prior records and report that the new selection was not saved', () => {
  const storage = new MemoryStorage();
  saveSelection(main, storage);
  const before = new Map(storage.values);
  storage.setItem = () => { throw new Error('Quota exceeded.'); };
  assert.equal(saveSelection(side, storage), false);
  assert.deepEqual(storage.values, before);
  assert.deepEqual(loadSelectionHistory(storage), [main]);
});

test('invalid selections never create false selection history', () => {
  const storage = new MemoryStorage();
  assert.equal(saveSelection({ ...main, recipeId: 'unknown-dish' }, storage), false);
  assert.deepEqual(storage.writes, []);
  assert.deepEqual(loadSelectionHistory(storage), []);
});

test('old identical choices keep their individual storage identities across reload and deletion', () => {
  const storage = new MemoryStorage();
  const legacyValue = JSON.stringify({ recipeId: main.recipeId, selectedAt: main.selectedAt, source: main.source });
  storage.setItem(SELECTION_HISTORY_PREFIX + 'legacy-a', legacyValue);
  storage.setItem(SELECTION_HISTORY_PREFIX + 'legacy-b', legacyValue);
  const stale = loadSelectionHistory(storage);
  assert.equal(saveSelection(side, storage), true);
  assert.equal(deleteSavedSelection(stale[1].id, storage), true);
  assert.equal(deleteSavedSelection(stale[1].id, storage), true);
  assert.deepEqual(loadSelectionHistory(storage), [stale[0], side]);
  assert.equal(storage.getItem(SELECTION_HISTORY_PREFIX + 'legacy-a'), legacyValue);
});

test('a failed persistent deletion reports failure and leaves the selection intact', () => {
  const storage = new MemoryStorage();
  saveSelection(main, storage);
  storage.removeItem = () => { throw new Error('Deletion is blocked.'); };
  assert.equal(deleteSavedSelection(main.id, storage), false);
  assert.deepEqual(loadSelectionHistory(storage), [main]);
});

test('existing history stays with Free and Premium preserves each new side pairing', () => {
  const storage = new MemoryStorage();
  saveSelection(main, storage);
  const store = createDemoAccountStore(storage);
  assert.equal(store.tier, 'free');
  store.switchTier('premium');
  const pairedSide: SelectionRecord = { ...side, mainRecipeId: 'tomato-pasta' };
  store.save('premium', pairedSide);
  const reloaded = createDemoAccountStore(storage);
  assert.equal(reloaded.tier, 'premium');
  assert.deepEqual(reloaded.read('free'), [main]);
  assert.deepEqual(reloaded.read('premium').filter(record => record.source === 'side'), [pairedSide]);
  assert.equal(reloaded.remove('premium', pairedSide.id), true);
  assert.deepEqual(reloaded.read('free'), [main]);
});

test('Premium sample dates stay fixed across visits, and independent deletions survive reload', () => {
  const storage = new MemoryStorage();
  let now = Date.parse('2026-11-21T12:00:00.000Z');
  const firstTab = createDemoAccountStore(storage, () => now);
  const original = firstTab.read('premium');
  const pasta = original.filter(record => record.recipeId === 'tomato-pasta');
  assert.equal(pasta.length, 5);
  assert.ok(pasta.every(record => now - Date.parse(record.selectedAt) <= 7 * 24 * 3_600_000));
  now += 9 * 24 * 3_600_000;
  const secondTab = createDemoAccountStore(storage, () => now);
  assert.deepEqual(secondTab.read('premium'), original);
  firstTab.remove('premium', pasta[0].id);
  secondTab.remove('premium', pasta[1].id);
  const reloaded = createDemoAccountStore(storage);
  assert.deepEqual(reloaded.read('premium'), original.filter(record => !pasta.slice(0, 2).some(pick => pick.id === record.id)));
  for (const record of reloaded.read('premium')) reloaded.remove('premium', record.id);
  assert.deepEqual(createDemoAccountStore(storage).read('premium'), []);
});

test('both accounts retain unsaved picks and removals when storage is unavailable', () => {
  const store = createDemoAccountStore(null);
  store.save('free', main);
  store.switchTier('premium');
  const sample = store.read('premium')[0];
  store.save('premium', side);
  assert.equal(store.remove('premium', sample.id), true);
  store.switchTier('free');
  assert.deepEqual(store.read('free'), [main]);
  store.switchTier('premium');
  assert.ok(store.read('premium').some(record => record.id === side.id));
  assert.ok(!store.read('premium').some(record => record.id === sample.id || record.id === main.id));
});

test('top meals count each selection and the demo variety score is fixed', () => {
  const meals = getTopMeals([side, main, { ...main, id: newSelectionId() }]);
  assert.deepEqual(meals.map(({ recipe, picks }) => [recipe.id, picks]), [['tomato-pasta', 2], ['crunchy-cucumber', 1]]);
  assert.equal(getDemoVarietyScore(), 72);
});
