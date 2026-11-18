import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_BATCHES } from './data';
import { activeRecipeId, flowReducer, initialState, type FlowAction, type FlowState, type RecoveryRoute } from './flow';

const id = 'demo-selection';
const selectedAt = '2026-11-12T18:30:00.000Z';

function apply(state: FlowState, ...actions: FlowAction[]): FlowState {
  return actions.reduce(flowReducer, state);
}

function start(): FlowState {
  return flowReducer(initialState, { type: 'START_DISCOVERY' });
}

function senses(): FlowState {
  return DEMO_BATCHES.initial.reduce((state) => flowReducer(state, { type: 'NEXT' }), start());
}

function refined(): FlowState {
  return apply(senses(), { type: 'CONTINUE' }, { type: 'CONTINUE' });
}

function assisted(route: RecoveryRoute): FlowState {
  return apply(refined(), { type: 'OPEN_RECOVERY' }, { type: 'CHOOSE_RECOVERY', route });
}

function exhausted(route: RecoveryRoute): FlowState {
  return DEMO_BATCHES[route].reduce((state) => flowReducer(state, { type: 'REJECT' }), assisted(route));
}

test('Home routes separate discovery from the shared manual hub', () => {
  assert.deepEqual(initialState.history, []);
  assert.equal(flowReducer(initialState, { type: 'BACK' }), initialState);
  assert.equal(start().screen, 'initial');
  const hub = flowReducer(initialState, { type: 'OPEN_HUB' });
  assert.equal(hub.screen, 'hub');
  assert.deepEqual(hub.selections, []);
  assert.equal(activeRecipeId(hub), null);
});

test('Settings and Loved Food return through their actual entry pages without recording selections', () => {
  const selections = [{ id, recipeId: 'tomato-pasta', selectedAt, source: 'discovery' as const }];
  const home = { ...initialState, selections };
  const settings = flowReducer(home, { type: 'OPEN_SETTINGS' });
  assert.equal(settings.screen, 'settings');
  assert.equal(settings.history.length, 1);
  const lovedFood = flowReducer(settings, { type: 'OPEN_LOVED_FOOD' });
  assert.equal(lovedFood.screen, 'loved-food');
  assert.equal(lovedFood.history.length, 2);
  assert.equal(activeRecipeId(lovedFood), null);
  assert.equal(lovedFood.selections, selections);
  assert.deepEqual(flowReducer(lovedFood, { type: 'BACK' }), settings);
  assert.deepEqual(apply(lovedFood, { type: 'BACK' }, { type: 'BACK' }), home);
});

test('Settings opens only from Home and Loved Food opens only from Settings', () => {
  assert.equal(flowReducer(initialState, { type: 'OPEN_LOVED_FOOD' }), initialState);
  const discovery = start();
  assert.equal(flowReducer(discovery, { type: 'OPEN_SETTINGS' }), discovery);
  const settings = flowReducer(initialState, { type: 'OPEN_SETTINGS' });
  assert.equal(flowReducer(settings, { type: 'OPEN_SETTINGS' }), settings);
  const lovedFood = flowReducer(settings, { type: 'OPEN_LOVED_FOOD' });
  assert.equal(flowReducer(lovedFood, { type: 'OPEN_LOVED_FOOD' }), lovedFood);
  assert.equal(flowReducer(lovedFood, { type: 'OPEN_SETTINGS' }), lovedFood);
  const hub = flowReducer(lovedFood, { type: 'OPEN_HUB' });
  assert.deepEqual(flowReducer(hub, { type: 'BACK' }), lovedFood);
});

test('initial browsing never commits and exhaustion advances to sensory preferences', () => {
  let state = start();
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[0]);
  assert.equal(flowReducer(state, { type: 'PREVIOUS' }), state);
  state = flowReducer(state, { type: 'NEXT' });
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[1]);
  state = flowReducer(state, { type: 'PREVIOUS' });
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[0]);

  state = senses();
  assert.equal(state.screen, 'senses');
  assert.deepEqual(state.selections, []);
  state = flowReducer(state, { type: 'BACK' });
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial.at(-1));
});

test('ratings remain independent, editable, and optional across the fixed stage order', () => {
  let state = apply(senses(),
    { type: 'RATE', cueId: 'savoury', value: 5 },
    { type: 'RATE', cueId: 'chewy', value: 4 },
    { type: 'RATE', cueId: 'chewy', value: 2 },
    { type: 'CONTINUE' },
    { type: 'RATE', cueId: 'japanese', value: 5 },
    { type: 'SET_TASTE_CATEGORY', value: 'Protein' },
    { type: 'RATE', cueId: 'tofu', value: 4 },
    { type: 'CONTINUE' },
  );
  assert.equal(state.screen, 'refined');
  assert.deepEqual(state.ratings, { savoury: 5, chewy: 2, japanese: 5, tofu: 4 });
  state = apply(state, { type: 'BACK' }, { type: 'BACK' });
  assert.equal(state.screen, 'senses');
  assert.equal(state.ratings.tofu, 4);
  assert.equal(refined().screen, 'refined', 'No rating is required to continue.');
  assert.deepEqual(state.selections, []);
});

test('cue navigation cycles within its category and preserves all ratings', () => {
  let state = apply(senses(),
    { type: 'NEXT_CUE', count: 2 },
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'NEXT_CUE', count: 2 },
  );
  assert.equal(state.indexes.senses, 0);
  state = apply(state, { type: 'NEXT_CUE', count: 2 }, { type: 'PREVIOUS' });
  assert.equal(state.indexes.senses, 0);
  state = apply(state,
    { type: 'CONTINUE' },
    { type: 'NEXT_CUE', count: 3 },
    { type: 'SET_TASTE_CATEGORY', value: 'Ingredients' },
  );
  assert.equal(state.indexes.tastes, 0);
  assert.equal(state.tasteCategory, 'Ingredients');
  assert.equal(state.ratings.soft, 4);
  assert.equal(flowReducer(state, { type: 'NEXT_CUE', count: 0 }), state);
});

test('rating controls accept only integer values from one through five on preference screens', () => {
  const state = senses();
  for (const value of [0, 6, 2.5, NaN]) {
    assert.equal(flowReducer(state, { type: 'RATE', cueId: 'soft', value }), state);
  }
  assert.equal(flowReducer(start(), { type: 'RATE', cueId: 'soft', value: 4 }).ratings.soft, undefined);
});

test('passing refined dishes retains skip context without duplicates', () => {
  let state = apply(refined(), { type: 'NEXT' }, { type: 'PREVIOUS' }, { type: 'REJECT' });
  assert.deepEqual(state.skippedRecipeIds, [DEMO_BATCHES.refined[0]]);
  for (let i = 1; i < DEMO_BATCHES.refined.length; i += 1) {
    state = flowReducer(state, { type: 'NEXT' });
  }
  assert.equal(state.screen, 'recovery');
  assert.deepEqual(state.skippedRecipeIds, [...DEMO_BATCHES.refined]);
  assert.deepEqual(state.selections, []);
});

test('manual recovery can return to refined dishes before a route is chosen', () => {
  const state = apply(refined(), { type: 'OPEN_RECOVERY' }, { type: 'BACK' });
  assert.equal(state.screen, 'refined');
  assert.equal(state.recoveryRoute, null);
  assert.equal(activeRecipeId(state), DEMO_BATCHES.refined[0]);
});

for (const route of ['different', 'easier', 'familiar'] as const) {
  test(`${route} recovery provides one batch and then waits for an explicit manual handoff`, () => {
    let state = assisted(route);
    assert.equal(state.screen, 'assisted');
    assert.equal(activeRecipeId(state), DEMO_BATCHES[route][0]);
    assert.equal(flowReducer(state, { type: 'CHOOSE_RECOVERY', route: 'choose' }), state);
    for (const recipeId of DEMO_BATCHES[route]) {
      assert.equal(activeRecipeId(state), recipeId);
      state = flowReducer(state, { type: 'REJECT' });
    }
    assert.equal(state.screen, 'exhausted');
    assert.equal(flowReducer(state, { type: 'NEXT' }), state);
    assert.equal(flowReducer(state, { type: 'OPEN_RECOVERY' }), state);
    assert.equal(flowReducer(state, { type: 'CHOOSE_RECOVERY', route: 'choose' }), state);
    assert.deepEqual(state.selections, []);
    state = flowReducer(state, { type: 'OPEN_HUB' });
    assert.equal(state.screen, 'hub');
  });
}

test('Help me choose offers exactly one dish and rejection ends assisted recovery', () => {
  assert.equal(DEMO_BATCHES.choose.length, 1);
  const state = assisted('choose');
  assert.equal(activeRecipeId(state), DEMO_BATCHES.choose[0]);
  assert.equal(flowReducer(state, { type: 'PREVIOUS' }), state);
  assert.equal(flowReducer(state, { type: 'REJECT' }).screen, 'exhausted');
});

for (const route of ['different', 'easier', 'familiar', 'choose'] as const) {
  test(`Back from exhausted ${route} recovery restores the last dish and then its chooser`, () => {
    let state = apply(senses(),
      { type: 'RATE', cueId: 'chewy', value: 4 },
      { type: 'CONTINUE' },
      { type: 'RATE', cueId: 'tofu', value: 5 },
      { type: 'CONTINUE' },
    );
    for (let index = 0; index < DEMO_BATCHES.refined.length; index += 1) {
      state = flowReducer(state, { type: 'NEXT' });
    }
    state = flowReducer(state, { type: 'CHOOSE_RECOVERY', route });
    for (let index = 0; index < DEMO_BATCHES[route].length; index += 1) {
      state = flowReducer(state, { type: 'REJECT' });
    }
    assert.equal(state.screen, 'exhausted');

    const restored = flowReducer(state, { type: 'BACK' });
    const lastRecipeId = DEMO_BATCHES[route].at(-1);
    assert.equal(restored.screen, 'assisted');
    assert.equal(activeRecipeId(restored), lastRecipeId);
    assert.equal(restored.indexes.assisted, DEMO_BATCHES[route].length - 1);
    assert.equal(restored.recoveryRoute, route);
    assert.deepEqual(restored.ratings, { chewy: 4, tofu: 5 });
    assert.deepEqual(restored.skippedRecipeIds, [...DEMO_BATCHES.refined]);
    assert.deepEqual(restored.selections, state.selections);
    assert.equal(restored.history.length, state.history.length - 1);

    const otherRoute = route === 'choose' ? 'different' : 'choose';
    assert.equal(flowReducer(restored, { type: 'OPEN_RECOVERY' }), restored);
    assert.equal(flowReducer(restored, { type: 'CHOOSE_RECOVERY', route: otherRoute }), restored);
    assert.deepEqual(flowReducer(restored, { type: 'REJECT' }), state);

    const chooser = flowReducer(restored, { type: 'BACK' });
    assert.equal(chooser.screen, 'recovery');
    assert.equal(chooser.recoveryRoute, null);
    assert.deepEqual(chooser.ratings, restored.ratings);
    assert.deepEqual(chooser.skippedRecipeIds, restored.skippedRecipeIds);
    const changedRoute = flowReducer(chooser, { type: 'CHOOSE_RECOVERY', route: otherRoute });
    assert.equal(changedRoute.screen, 'assisted');
    assert.equal(changedRoute.recoveryRoute, otherRoute);
    assert.equal(activeRecipeId(changedRoute), DEMO_BATCHES[otherRoute][0]);

    const committed = flowReducer(restored, { type: 'COMMIT', id, selectedAt });
    assert.equal(committed.screen, 'recipe');
    assert.equal(activeRecipeId(committed), lastRecipeId);
    assert.deepEqual(committed.selections, [{ id, recipeId: lastRecipeId, selectedAt, source: 'recovery' }]);
  });
}

test('the manual hub preserves search and category when a preview closes without commitment', () => {
  const state = apply(initialState,
    { type: 'OPEN_HUB' },
    { type: 'SET_SEARCH', value: 'pasta' },
    { type: 'SET_CATEGORY', value: 'Pasta' },
    { type: 'OPEN_PREVIEW', recipeId: DEMO_BATCHES.initial[0] },
  );
  assert.equal(state.screen, 'preview');
  assert.deepEqual(state.selections, []);
  assert.equal(flowReducer(state, { type: 'DONE' }), state);
  const hub = flowReducer(state, { type: 'BACK' });
  assert.equal(hub.screen, 'hub');
  assert.equal(hub.search, 'pasta');
  assert.equal(hub.category, 'Pasta');
  assert.deepEqual(hub.selections, []);
});

test('the manual hub returns to its actual origin, including every recovery and apology', () => {
  const preview = apply(initialState,
    { type: 'OPEN_HUB' },
    { type: 'SET_SEARCH', value: 'pasta' },
    { type: 'SET_CATEGORY', value: 'Pasta' },
    { type: 'OPEN_PREVIEW', recipeId: DEMO_BATCHES.initial[0] },
  );
  const origins = [
    initialState,
    start(),
    senses(),
    apply(senses(), { type: 'CONTINUE' }),
    refined(),
    apply(refined(), { type: 'NEXT' }, { type: 'OPEN_RECOVERY' }),
    preview,
    ...(['different', 'easier', 'familiar', 'choose'] as const).flatMap(route => [assisted(route), exhausted(route)]),
  ];
  for (const origin of origins) {
    const hub = flowReducer(origin, { type: 'OPEN_HUB' });
    assert.equal(hub.screen, 'hub');
    assert.equal(hub.history.length, origin.history.length + 1);
    assert.deepEqual(flowReducer(hub, { type: 'BACK' }), origin, `The hub must return to ${origin.screen}, not a fixed Home destination.`);
  }
});

test('the Home link preserves session state and new routes return to Home', () => {
  const origin = apply(senses(),
    { type: 'NEXT_CUE', count: 3 },
    { type: 'RATE', cueId: 'soft', value: 4 },
  );
  const home = flowReducer(origin, { type: 'GO_HOME' });
  assert.equal(home.screen, 'home');
  assert.equal(home.history.length, origin.history.length + 1);
  assert.deepEqual(home.ratings, origin.ratings);
  const hub = flowReducer(home, { type: 'OPEN_HUB' });
  assert.deepEqual(flowReducer(hub, { type: 'BACK' }), home);
  assert.equal(flowReducer(initialState, { type: 'GO_HOME' }), initialState);
});

test('starting discovery from a header link restores the previous session when navigating Back', () => {
  const origin = apply(senses(),
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'CONTINUE' },
    { type: 'RATE', cueId: 'tofu', value: 5 },
    { type: 'CONTINUE' },
    { type: 'NEXT' },
    { type: 'OPEN_HUB' },
    { type: 'SET_SEARCH', value: 'rice' },
    { type: 'SET_CATEGORY', value: 'Rice' },
  );
  const newDiscovery = flowReducer(origin, { type: 'START_DISCOVERY' });
  assert.equal(newDiscovery.screen, 'initial');
  assert.deepEqual(newDiscovery.ratings, {});
  assert.deepEqual(newDiscovery.skippedRecipeIds, []);
  assert.deepEqual(flowReducer(newDiscovery, { type: 'BACK' }), origin);

  const backToRefined = apply(newDiscovery, { type: 'BACK' }, { type: 'BACK' });
  assert.equal(backToRefined.screen, 'refined');
  assert.equal(activeRecipeId(backToRefined), DEMO_BATCHES.refined[1]);
  assert.deepEqual(backToRefined.ratings, { soft: 4, tofu: 5 });
  assert.deepEqual(backToRefined.skippedRecipeIds, [DEMO_BATCHES.refined[0]]);
});

test('card browsing, cue controls, ratings, filters, and duplicate header destinations do not add pages', () => {
  const initial = start();
  const browsed = apply(initial, { type: 'NEXT' }, { type: 'PREVIOUS' }, { type: 'NEXT' });
  assert.deepEqual(browsed.history, initial.history);
  assert.equal(flowReducer(browsed, { type: 'START_DISCOVERY' }), browsed);
  assert.equal(flowReducer(browsed, { type: 'BACK' }).screen, 'home');

  const sensory = senses();
  const rated = apply(sensory,
    { type: 'NEXT_CUE', count: 3 },
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'PREVIOUS' },
  );
  assert.deepEqual(rated.history, sensory.history);
  assert.equal(flowReducer(rated, { type: 'BACK' }).screen, 'initial');

  const tastes = flowReducer(rated, { type: 'CONTINUE' });
  const category = apply(tastes,
    { type: 'SET_TASTE_CATEGORY', value: 'Protein' },
    { type: 'NEXT_CUE', count: 2 },
    { type: 'RATE', cueId: 'tofu', value: 5 },
  );
  assert.deepEqual(category.history, tastes.history);
  assert.equal(flowReducer(category, { type: 'BACK' }).screen, 'senses');

  const hub = flowReducer(initialState, { type: 'OPEN_HUB' });
  const filtered = apply(hub,
    { type: 'SET_SEARCH', value: 'pasta' },
    { type: 'SET_CATEGORY', value: 'Pasta' },
  );
  assert.deepEqual(filtered.history, hub.history);
  assert.equal(flowReducer(filtered, { type: 'OPEN_HUB' }), filtered);
  assert.equal(flowReducer(filtered, { type: 'BACK' }).screen, 'home');
});

test('all explicit dish commitments open the shared recipe immediately and record one selection', () => {
  const preview = apply(initialState,
    { type: 'OPEN_HUB' },
    { type: 'OPEN_PREVIEW', recipeId: DEMO_BATCHES.initial[0] },
  );
  const examples = [
    { state: start(), source: 'discovery' },
    { state: apply(start(), { type: 'NEXT' }), source: 'discovery' },
    { state: apply(refined(), { type: 'NEXT' }), source: 'discovery' },
    { state: assisted('different'), source: 'recovery' },
    { state: assisted('easier'), source: 'recovery' },
    { state: assisted('familiar'), source: 'recovery' },
    { state: assisted('choose'), source: 'recovery' },
    { state: preview, source: 'hub' },
  ];
  for (const example of examples) {
    const recipeId = activeRecipeId(example.state);
    const recipe = flowReducer(example.state, { type: 'COMMIT', id, selectedAt });
    assert.equal(recipe.screen, 'recipe');
    assert.equal(activeRecipeId(recipe), recipeId);
    assert.deepEqual(recipe.selections, [{ id, recipeId, selectedAt, source: example.source }]);
    assert.equal(flowReducer(recipe, { type: 'COMMIT', id, selectedAt }), recipe, 'A repeated click cannot duplicate the selection.');
    const origin = flowReducer(recipe, { type: 'BACK' });
    assert.equal(origin.screen, example.state.screen);
    assert.equal(activeRecipeId(origin), recipeId);
    assert.deepEqual(origin.selections, recipe.selections, 'Back preserves the recorded choice without adding another.');
  }
});

test('choosing a side opens its recipe and returning to the main does not record another selection', () => {
  const main = flowReducer(start(), { type: 'COMMIT', id, selectedAt });
  const sideId = 'demo-side';
  const sideAction: FlowAction = { type: 'CHOOSE_SIDE', id: 'side-selection', recipeId: sideId, selectedAt: '2026-11-12T18:31:00.000Z' };
  const side = flowReducer(main, sideAction);
  assert.equal(side.screen, 'recipe');
  assert.equal(activeRecipeId(side), sideId);
  assert.deepEqual(side.recipePath, [activeRecipeId(main), sideId]);
  assert.deepEqual(side.selections[1], { id: 'side-selection', recipeId: sideId, selectedAt: sideAction.selectedAt, source: 'side' });
  assert.equal(flowReducer(side, sideAction), side);
  const restored = flowReducer(side, { type: 'BACK_TO_MAIN' });
  assert.equal(activeRecipeId(restored), activeRecipeId(main));
  assert.equal(restored.selections.length, 2);
  assert.equal(flowReducer(side, { type: 'BACK' }).recipePath.length, 1);
  const origin = flowReducer(restored, { type: 'BACK' });
  assert.equal(origin.screen, 'initial', 'Returning from the side must pop its entry instead of adding another main recipe entry.');
  assert.equal(origin.selections.length, 2);
});

test('selection records survive consecutive Back actions across a new-session boundary', () => {
  const origin = apply(senses(),
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'OPEN_HUB' },
  );
  const recipe = apply(origin,
    { type: 'START_DISCOVERY' },
    { type: 'COMMIT', id, selectedAt },
    { type: 'CHOOSE_SIDE', id: 'side-selection', recipeId: 'demo-side', selectedAt: '2026-11-12T18:31:00.000Z' },
  );
  let state = recipe;
  for (const screen of ['recipe', 'initial', 'hub', 'senses', 'initial', 'home']) {
    state = flowReducer(state, { type: 'BACK' });
    assert.equal(state.screen, screen);
    assert.deepEqual(state.selections, recipe.selections);
    if (screen === 'hub' || screen === 'senses') assert.deepEqual(state.ratings, { soft: 4 });
  }
  assert.deepEqual(state.history, []);
  assert.equal(flowReducer(state, { type: 'BACK' }), state);
  assert.deepEqual(state.ratings, {}, 'Returning before the original session restores its empty ratings.');
});

test('Done ends choosing without requiring a side or recording cooking or consumption', () => {
  const recipe = flowReducer(start(), { type: 'COMMIT', id, selectedAt });
  const home = flowReducer(recipe, { type: 'DONE' });
  assert.equal(home.screen, 'home');
  assert.deepEqual(home.recipePath, []);
  assert.deepEqual(home.history, []);
  assert.equal(flowReducer(home, { type: 'BACK' }), home);
  assert.deepEqual(home.selections, recipe.selections);
  assert.deepEqual(Object.keys(home.selections[0]).sort(), ['id', 'recipeId', 'selectedAt', 'source']);
});

test('a new discovery resets its session while preserving previous selection records', () => {
  const previous = apply(assisted('easier'), { type: 'COMMIT', id, selectedAt }, { type: 'DONE' });
  const state = flowReducer(previous, { type: 'START_DISCOVERY' });
  assert.equal(state.screen, 'initial');
  assert.equal(state.recoveryRoute, null);
  assert.deepEqual(state.ratings, {});
  assert.deepEqual(state.skippedRecipeIds, []);
  assert.deepEqual(state.recipePath, []);
  assert.deepEqual(state.selections, previous.selections);
  assert.equal(initialState.screen, 'home');
  assert.deepEqual(initialState.selections, []);
});

test('deleting one choice preserves identical picks through navigation and later commits', () => {
  const first = flowReducer(start(), { type: 'COMMIT', id: 'first', selectedAt });
  const again = apply(first, { type: 'DONE' }, { type: 'START_DISCOVERY' }, { type: 'COMMIT', id: 'second', selectedAt });
  const gallery = apply(again, { type: 'DONE' }, { type: 'OPEN_SETTINGS' }, { type: 'OPEN_LOVED_FOOD' });
  const updated = apply(gallery, { type: 'REMOVE_SELECTION', id: 'first' }, { type: 'BACK' }, { type: 'BACK' });
  assert.deepEqual(updated.selections, [again.selections[1]]);
  const next = apply(updated, { type: 'START_DISCOVERY' }, { type: 'COMMIT', id: 'third', selectedAt });
  assert.deepEqual(next.selections.map(record => record.id), ['second', 'third']);
});
