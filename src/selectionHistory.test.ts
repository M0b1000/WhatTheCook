import assert from 'node:assert/strict';
import test from 'node:test';
import type { SelectionRecord } from './flow';
import { appendSelectionHistory, loadSelectionHistory, SELECTION_HISTORY_PREFIX } from './selectionHistory';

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
  setItem(key: string, value: string) {
    this.writes.push(key);
    this.values.set(key, value);
  }
}

const main: SelectionRecord = { recipeId: 'tomato-pasta', selectedAt: '2026-11-18T18:30:00.000Z', source: 'discovery' };
const side: SelectionRecord = { recipeId: 'crunchy-cucumber', selectedAt: '2026-11-18T18:31:00.000Z', source: 'side' };

test('selection history persists all commitment sources and loads chronologically', () => {
  const storage = new MemoryStorage();
  const records: SelectionRecord[] = [
    main,
    { recipeId: 'mushroom-rice', selectedAt: '2026-11-18T18:30:10.000Z', source: 'recovery' },
    { recipeId: 'mushroom-udon', selectedAt: '2026-11-18T18:30:20.000Z', source: 'hub' },
    side,
  ];
  assert.equal(appendSelectionHistory([...records].reverse(), storage), true);
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.equal(storage.writes.length, records.length);
});

test('repeat picks, identical timestamps, and side selections remain separate records', () => {
  const storage = new MemoryStorage();
  const records = [main, main, side, side];
  assert.equal(appendSelectionHistory(records, storage), true);
  assert.equal(storage.length, 4);
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.equal(new Set(storage.writes).size, 4);
});

test('equal-time entries retain session insertion order regardless of storage enumeration order', () => {
  const storage = new MemoryStorage();
  const records: SelectionRecord[] = [main, { ...side, selectedAt: main.selectedAt }, { ...main, source: 'hub' }];
  appendSelectionHistory(records.slice(0, 2), storage);
  appendSelectionHistory(records.slice(2), storage);
  storage.reverseEnumeration = true;
  assert.deepEqual(loadSelectionHistory(storage), records);
  assert.deepEqual(loadSelectionHistory(storage), records);
});

test('independent writers append without replacing histories loaded before another write', () => {
  const storage = new MemoryStorage();
  appendSelectionHistory([main], storage);
  const originalKey = storage.key(0)!;
  const originalValue = storage.getItem(originalKey);
  const firstTab = loadSelectionHistory(storage);
  const secondTab = loadSelectionHistory(storage);
  assert.deepEqual(firstTab, secondTab);

  const laterMain = { ...main, selectedAt: '2026-11-18T18:32:00.000Z' };
  appendSelectionHistory([side], storage);
  appendSelectionHistory([laterMain], storage);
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

  assert.deepEqual(loadSelectionHistory(storage), [main]);
  assert.deepEqual(storage.values, before);
  assert.deepEqual(storage.writes, []);
  appendSelectionHistory([side], storage);
  for (const [key, value] of before) assert.equal(storage.getItem(key), value);
});

test('unavailable storage falls back safely without modifying in-memory selections', () => {
  const records = [main, side];
  assert.deepEqual(loadSelectionHistory(null), []);
  assert.equal(appendSelectionHistory(records, null), false);
  const blocked = {
    get length(): number { throw new Error('Storage is blocked.'); },
    key(): string | null { throw new Error('Storage is blocked.'); },
    getItem(): string | null { throw new Error('Storage is blocked.'); },
    setItem(): void { throw new Error('Storage is blocked.'); },
  };
  assert.deepEqual(loadSelectionHistory(blocked), []);
  assert.equal(appendSelectionHistory(records, blocked), false);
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
  assert.deepEqual(loadSelectionHistory(storage), [side]);
});

test('quota failures preserve prior records and report that the new selection was not saved', () => {
  const storage = new MemoryStorage();
  appendSelectionHistory([main], storage);
  const before = new Map(storage.values);
  storage.setItem = () => { throw new Error('Quota exceeded.'); };
  assert.equal(appendSelectionHistory([side], storage), false);
  assert.deepEqual(storage.values, before);
  assert.deepEqual(loadSelectionHistory(storage), [main]);
});

test('empty or invalid append requests never create false selection history', () => {
  const storage = new MemoryStorage();
  assert.equal(appendSelectionHistory([], storage), true);
  assert.equal(appendSelectionHistory([], null), true);
  assert.equal(appendSelectionHistory([{ ...main, recipeId: 'unknown-dish' }], storage), false);
  assert.deepEqual(storage.writes, []);
  assert.deepEqual(loadSelectionHistory(storage), []);
});
