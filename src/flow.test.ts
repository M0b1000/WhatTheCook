import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_BATCHES } from './data';
import { activeRecipeId, dishBatch, flowReducer, initialState, type FlowAction, type FlowState, type RecoveryRoute } from './flow';
import { getDemoBalanceSuggestion, getDemoCheaperBatch, getDemoSideIds, getDemoSwaps } from './premium';

const id = 'demo-selection';
const selectedAt = '2026-11-12T18:30:00.000Z';

function apply(state: FlowState, ...actions: FlowAction[]): FlowState {
  return actions.reduce(flowReducer, state);
}

function start(): FlowState {
  return flowReducer(initialState, { type: 'START_DISCOVERY' });
}

function senses(): FlowState {
  const end = DEMO_BATCHES.initial.reduce((state) => flowReducer(state, { type: 'NEXT' }), start());
  return flowReducer(end, { type: 'CONTINUE' });
}

function refined(): FlowState {
  return apply(senses(), { type: 'CONTINUE' }, { type: 'CONTINUE' });
}

function assisted(route: RecoveryRoute): FlowState {
  return apply(refined(), { type: 'OPEN_RECOVERY' }, { type: 'CHOOSE_RECOVERY', route });
}

function exhausted(route: RecoveryRoute): FlowState {
  const state = assisted(route);
  if (route === 'choose') return flowReducer(state, { type: 'REJECT' });
  const end = dishBatch(state).reduce((page) => flowReducer(page, { type: 'NEXT' }), state);
  return flowReducer(end, { type: 'CONTINUE' });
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

test('the chef opens choices in place, Back restores them, and finishing starts a fresh dashboard', () => {
  const menu = flowReducer(initialState, { type: 'OPEN_HOME_CHOICES' });
  assert.equal(menu.homeChoicesOpen, true);
  assert.deepEqual(menu.history, []);
  for (const type of ['START_DISCOVERY', 'OPEN_HUB', 'OPEN_SETTINGS'] as const) {
    assert.deepEqual(apply(menu, { type }, { type: 'BACK' }), menu);
  }
  const switched = apply(menu, { type: 'OPEN_SETTINGS' }, { type: 'SWITCH_ACCOUNT', tier: 'premium', selections: [] }, { type: 'BACK' });
  assert.equal(switched.homeChoicesOpen, true);
  assert.equal(switched.tier, 'premium');
  assert.deepEqual(apply(switched, { type: 'OPEN_WEEK_PLAN' }, { type: 'BACK' }), switched);
  const done = apply(menu, { type: 'START_DISCOVERY' }, { type: 'COMMIT', id, selectedAt }, { type: 'DONE' });
  assert.equal(done.homeChoicesOpen, false);
  assert.equal(apply(menu, { type: 'OPEN_HUB' }, { type: 'GO_HOME' }).homeChoicesOpen, false);
  assert.equal(flowReducer(menu, { type: 'GO_HOME' }).homeChoicesOpen, false);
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

test('the Free comparison returns to every entry page without changing its controls or choices', () => {
  const settings = flowReducer(initialState, { type: 'OPEN_SETTINGS' });
  const hub = apply(initialState,
    { type: 'OPEN_HUB' }, { type: 'SET_SEARCH', value: 'pasta' }, { type: 'SET_CATEGORY', value: 'Comfort' });
  const preview = flowReducer(hub, { type: 'OPEN_PREVIEW', recipeId: 'tomato-pasta' });
  const rated = apply(senses(), { type: 'RATE', cueId: 'savoury', value: 5 }, { type: 'NEXT_CUE', count: 4 });
  const origins = [
    initialState,
    flowReducer(initialState, { type: 'OPEN_HOME_CHOICES' }),
    settings,
    flowReducer(settings, { type: 'OPEN_PROFILE' }),
    flowReducer(settings, { type: 'OPEN_LOVED_FOOD' }),
    apply(start(), { type: 'NEXT' }),
    rated,
    apply(rated, { type: 'CONTINUE' }, { type: 'SET_TASTE_CATEGORY', value: 'Protein' }),
    apply(refined(), { type: 'NEXT' }),
    apply(refined(), { type: 'OPEN_RECOVERY' }),
    assisted('different'),
    exhausted('easier'),
    hub,
    preview,
    flowReducer(preview, { type: 'COMMIT', id, selectedAt }),
  ];

  for (const origin of origins) {
    const comparison = flowReducer(origin, { type: 'OPEN_PREMIUM_COMPARISON' });
    assert.equal(comparison.screen, 'premium-comparison');
    assert.equal(comparison.history.length, origin.history.length + 1);
    assert.equal(comparison.selections, origin.selections);
    assert.equal(flowReducer(comparison, { type: 'OPEN_PREMIUM_COMPARISON' }), comparison);
    assert.deepEqual(flowReducer(comparison, { type: 'BACK' }), origin, `Restore ${origin.screen} exactly.`);
  }
});

test('Get Premium starts at the resting Premium home with its own history and no earlier navigation', () => {
  const freeRecipe = apply(refined(), { type: 'COMMIT', id, selectedAt });
  const comparison = flowReducer(freeRecipe, { type: 'OPEN_PREMIUM_COMPARISON' });
  const premiumSelections = [{ id: 'premium-pick', recipeId: 'mushroom-rice', selectedAt, source: 'hub' as const }];
  const premium = flowReducer(comparison, { type: 'SWITCH_ACCOUNT', tier: 'premium', selections: premiumSelections });
  assert.deepEqual(premium, { ...initialState, tier: 'premium', selections: premiumSelections });
  assert.equal(flowReducer(premium, { type: 'BACK' }), premium);
  assert.equal(flowReducer(premium, { type: 'OPEN_PREMIUM_COMPARISON' }), premium);
  assert.deepEqual(freeRecipe.selections, [{ id, recipeId: DEMO_BATCHES.refined[0], selectedAt, source: 'discovery' }]);

  const unchanged = flowReducer(comparison, { type: 'SWITCH_ACCOUNT', tier: 'free', selections: [] });
  assert.equal(unchanged, comparison);
  assert.equal(flowReducer(freeRecipe, { type: 'SWITCH_ACCOUNT', tier: 'premium', selections: premiumSelections }), freeRecipe);
  const premiumSettings = flowReducer(premium, { type: 'OPEN_SETTINGS' });
  const free = flowReducer(premiumSettings, { type: 'SWITCH_ACCOUNT', tier: 'free', selections: freeRecipe.selections });
  assert.equal(free.screen, 'settings');
  assert.equal(free.selections, freeRecipe.selections);
  assert.equal(flowReducer(free, { type: 'BACK' }).screen, 'home');
});

test('initial browsing never commits and requires Continue at the end before sensory preferences', () => {
  let state = start();
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[0]);
  assert.equal(flowReducer(state, { type: 'CONTINUE' }), state);
  assert.equal(flowReducer(state, { type: 'PREVIOUS' }), state);
  state = flowReducer(state, { type: 'NEXT' });
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[1]);
  state = flowReducer(state, { type: 'PREVIOUS' });
  assert.equal(activeRecipeId(state), DEMO_BATCHES.initial[0]);

  state = DEMO_BATCHES.initial.reduce(page => flowReducer(page, { type: 'NEXT' }), state);
  assert.equal(state.screen, 'initial');
  assert.equal(state.indexes.initial, DEMO_BATCHES.initial.length);
  assert.equal(activeRecipeId(state), null);
  assert.equal(flowReducer(state, { type: 'NEXT' }), state);
  assert.equal(flowReducer(state, { type: 'COMMIT', id, selectedAt }), state);
  const end = state;
  state = flowReducer(end, { type: 'CONTINUE' });
  assert.equal(state.screen, 'senses');
  assert.deepEqual(state.selections, []);
  state = flowReducer(state, { type: 'BACK' });
  assert.deepEqual(state, end);
  state = flowReducer(state, { type: 'PREVIOUS' });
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

test('cue decks stop at the end and only an explicit restart returns to the first card', () => {
  let state = apply(senses(),
    { type: 'NEXT_CUE', count: 2 },
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'NEXT_CUE', count: 2 },
  );
  assert.equal(state.indexes.senses, 2);
  assert.equal(flowReducer(state, { type: 'NEXT_CUE', count: 2 }), state);
  state = flowReducer(state, { type: 'PREVIOUS' });
  assert.equal(state.indexes.senses, 1, 'Previous from the end restores the final cue.');
  state = flowReducer(state, { type: 'NEXT_CUE', count: 2 });
  const end = state;
  state = apply(state, { type: 'CONTINUE' }, { type: 'BACK' });
  assert.deepEqual(state, end, 'Back restores the end frame instead of starting a new deck.');
  state = flowReducer(state, { type: 'RESTART_CUES' });
  assert.equal(state.indexes.senses, 0);
  assert.deepEqual(state.ratings, end.ratings);
  assert.deepEqual(state.history, end.history);
  state = apply(state,
    { type: 'CONTINUE' },
    { type: 'NEXT_CUE', count: 3 },
    { type: 'SET_TASTE_CATEGORY', value: 'Ingredients' },
  );
  assert.equal(state.indexes.tastes, 0);
  assert.equal(state.tasteCategory, 'Ingredients');
  assert.equal(state.ratings.soft, 4);
  assert.equal(flowReducer(state, { type: 'NEXT_CUE', count: 0 }), state);
  state = apply(state, { type: 'NEXT_CUE', count: 1 }, { type: 'NEXT_CUE', count: 1 });
  assert.equal(state.indexes.tastes, 1, 'A one-card deck also stops at its end.');
  state = flowReducer(state, { type: 'RESTART_CUES' });
  assert.equal(state.indexes.tastes, 0);
  assert.equal(state.tasteCategory, 'Ingredients');
  assert.equal(state.ratings.soft, 4);
  const finiteDeck = start();
  assert.equal(flowReducer(finiteDeck, { type: 'RESTART_CUES' }), finiteDeck);
});

test('rating controls accept only integer values from one through five on preference screens', () => {
  const state = senses();
  for (const value of [0, 6, 2.5, NaN]) {
    assert.equal(flowReducer(state, { type: 'RATE', cueId: 'soft', value }), state);
  }
  assert.equal(flowReducer(start(), { type: 'RATE', cueId: 'soft', value: 4 }).ratings.soft, undefined);
});

test('passing refined dishes retains skip context without duplicates', () => {
  let state = apply(refined(), { type: 'NEXT' }, { type: 'PREVIOUS' }, { type: 'NEXT' });
  assert.deepEqual(state.skippedRecipeIds, [DEMO_BATCHES.refined[0]]);
  for (let i = 1; i < DEMO_BATCHES.refined.length; i += 1) {
    state = flowReducer(state, { type: 'NEXT' });
  }
  assert.equal(state.screen, 'refined');
  assert.equal(activeRecipeId(state), null);
  assert.deepEqual(state.skippedRecipeIds, [...DEMO_BATCHES.refined]);
  assert.deepEqual(state.selections, []);
  assert.equal(flowReducer(state, { type: 'NEXT' }), state);
  const chooser = flowReducer(state, { type: 'CONTINUE' });
  assert.equal(chooser.screen, 'recovery');
  assert.deepEqual(flowReducer(chooser, { type: 'BACK' }), state);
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
      assert.equal(flowReducer(state, { type: 'REJECT' }), state);
      assert.equal(flowReducer(state, { type: 'CONTINUE' }), state);
      state = flowReducer(state, { type: 'NEXT' });
    }
    assert.equal(state.screen, 'assisted');
    assert.equal(activeRecipeId(state), null);
    assert.equal(flowReducer(state, { type: 'NEXT' }), state);
    assert.equal(flowReducer(state, { type: 'COMMIT', id, selectedAt }), state);
    state = flowReducer(state, { type: 'CONTINUE' });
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
  assert.equal(flowReducer(state, { type: 'NEXT' }), state);
  assert.equal(flowReducer(state, { type: 'CONTINUE' }), state);
  assert.equal(flowReducer(state, { type: 'REJECT' }).screen, 'exhausted');
});

for (const route of ['different', 'easier', 'familiar', 'choose'] as const) {
  test(`Back from exhausted ${route} recovery restores its previous position and then its chooser`, () => {
    let state = apply(senses(),
      { type: 'RATE', cueId: 'chewy', value: 4 },
      { type: 'CONTINUE' },
      { type: 'RATE', cueId: 'tofu', value: 5 },
      { type: 'CONTINUE' },
    );
    for (let index = 0; index < DEMO_BATCHES.refined.length; index += 1) {
      state = flowReducer(state, { type: 'NEXT' });
    }
    state = apply(state, { type: 'CONTINUE' }, { type: 'CHOOSE_RECOVERY', route });
    if (route === 'choose') {
      state = flowReducer(state, { type: 'REJECT' });
    } else {
      state = dishBatch(state).reduce(page => flowReducer(page, { type: 'NEXT' }), state);
      state = flowReducer(state, { type: 'CONTINUE' });
    }
    assert.equal(state.screen, 'exhausted');

    const restored = flowReducer(state, { type: 'BACK' });
    const lastRecipeId = DEMO_BATCHES[route].at(-1);
    assert.equal(restored.screen, 'assisted');
    assert.equal(activeRecipeId(restored), route === 'choose' ? lastRecipeId : null);
    assert.equal(restored.indexes.assisted, DEMO_BATCHES[route].length - (route === 'choose' ? 1 : 0));
    assert.equal(restored.recoveryRoute, route);
    assert.deepEqual(restored.ratings, { chewy: 4, tofu: 5 });
    assert.deepEqual(restored.skippedRecipeIds, [...DEMO_BATCHES.refined]);
    assert.deepEqual(restored.selections, state.selections);
    assert.equal(restored.history.length, state.history.length - 1);

    const otherRoute = route === 'choose' ? 'different' : 'choose';
    assert.equal(flowReducer(restored, { type: 'OPEN_RECOVERY' }), restored);
    assert.equal(flowReducer(restored, { type: 'CHOOSE_RECOVERY', route: otherRoute }), restored);
    assert.deepEqual(flowReducer(restored, { type: route === 'choose' ? 'REJECT' : 'CONTINUE' }), state);

    const chooser = flowReducer(restored, { type: 'BACK' });
    assert.equal(chooser.screen, 'recovery');
    assert.equal(chooser.recoveryRoute, null);
    assert.deepEqual(chooser.ratings, restored.ratings);
    assert.deepEqual(chooser.skippedRecipeIds, restored.skippedRecipeIds);
    const changedRoute = flowReducer(chooser, { type: 'CHOOSE_RECOVERY', route: otherRoute });
    assert.equal(changedRoute.screen, 'assisted');
    assert.equal(changedRoute.recoveryRoute, otherRoute);
    assert.equal(activeRecipeId(changedRoute), DEMO_BATCHES[otherRoute][0]);

    const lastDish = route === 'choose' ? restored : flowReducer(restored, { type: 'PREVIOUS' });
    const committed = flowReducer(lastDish, { type: 'COMMIT', id, selectedAt });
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

test('each Premium side needs its own commitment and returns through its preview to the same main', () => {
  const mainId = 'tomato-pasta';
  const freeMain = apply(initialState, { type: 'OPEN_HUB' }, { type: 'OPEN_PREVIEW', recipeId: mainId }, { type: 'COMMIT', id, selectedAt });
  const sides = getDemoSideIds(mainId);
  assert.equal(sides.length, 2);
  assert.equal(flowReducer(freeMain, { type: 'OPEN_SIDE_PREVIEW', recipeId: sides[0] }), freeMain);
  const premiumHome: FlowState = { ...initialState, tier: 'premium' };
  let main = apply(premiumHome, { type: 'OPEN_HUB' }, { type: 'OPEN_PREVIEW', recipeId: mainId }, { type: 'COMMIT', id, selectedAt });
  assert.equal(flowReducer(main, { type: 'OPEN_SIDE_PREVIEW', recipeId: mainId }), main);
  for (const [index, sideId] of sides.entries()) {
    const preview = flowReducer(main, { type: 'OPEN_SIDE_PREVIEW', recipeId: sideId });
    assert.equal(preview.screen, 'preview');
    assert.deepEqual(preview.selections, main.selections);
    assert.deepEqual(flowReducer(preview, { type: 'BACK' }), main);
    const side = flowReducer(preview, { type: 'COMMIT', id: 'side-' + index, selectedAt });
    assert.equal(side.screen, 'recipe');
    assert.deepEqual(side.recipePath, [mainId, sideId]);
    assert.deepEqual(side.selections.at(-1), { id: 'side-' + index, recipeId: sideId, mainRecipeId: mainId, selectedAt, source: 'side' });
    assert.equal(flowReducer(side, { type: 'OPEN_SIDE_PREVIEW', recipeId: sides[0] }), side);
    const restored = flowReducer(side, { type: 'BACK' });
    assert.equal(restored.screen, 'preview');
    assert.equal(activeRecipeId(restored), sideId);
    main = flowReducer(restored, { type: 'BACK' });
    assert.equal(main.screen, 'recipe');
    assert.equal(activeRecipeId(main), mainId);
    assert.equal(main.selections.length, index + 2);
    assert.deepEqual(main.sideIds, sides, 'Back restores the suggestions from this main choice.');
    const done = flowReducer(side, { type: 'DONE' });
    assert.equal(done.screen, 'home');
    assert.equal(done.tier, 'premium');
    assert.deepEqual(done.selections, side.selections);
  }
  const nextPick = apply(main, { type: 'BACK' }, { type: 'COMMIT', id: 'main-again', selectedAt });
  assert.deepEqual(nextPick.sideIds, [sides[1], sides[0]]);
  const otherMain = apply(nextPick, { type: 'DONE' }, { type: 'OPEN_HUB' },
    { type: 'OPEN_PREVIEW', recipeId: 'mushroom-rice' }, { type: 'COMMIT', id: 'another-main', selectedAt });
  assert.deepEqual(otherMain.sideIds, getDemoSideIds('mushroom-rice'), 'Only previous pairings with this main affect its suggestions.');
});

test('selection records survive consecutive Back actions across a new-session boundary', () => {
  const origin = apply(senses(),
    { type: 'RATE', cueId: 'soft', value: 4 },
    { type: 'OPEN_HUB' },
  );
  const recipe = apply(origin,
    { type: 'START_DISCOVERY' },
    { type: 'COMMIT', id, selectedAt },
  );
  let state = recipe;
  for (const screen of ['initial', 'hub', 'senses', 'initial', 'home']) {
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

test('switching accounts restores the selected history and resets navigation to Settings above Home', () => {
  const free = apply(start(), { type: 'COMMIT', id, selectedAt }, { type: 'DONE' }, { type: 'OPEN_SETTINGS' });
  const premium = flowReducer(free, { type: 'SWITCH_ACCOUNT', tier: 'premium', selections: [] });
  assert.equal(premium.screen, 'settings');
  assert.deepEqual(premium.selections, []);
  const stats = apply(premium, { type: 'OPEN_PROFILE' }, { type: 'OPEN_STATS' });
  assert.equal(stats.screen, 'stats');
  assert.deepEqual(apply(stats, { type: 'BACK' }, { type: 'BACK' }), premium);
  const home = flowReducer(premium, { type: 'BACK' });
  assert.equal(home.screen, 'home');
  assert.deepEqual(home.history, []);
  const week = flowReducer(home, { type: 'OPEN_WEEK_PLAN' });
  assert.equal(week.screen, 'week-plan');
  assert.deepEqual(flowReducer(week, { type: 'BACK' }), home);
  assert.equal(flowReducer(week, { type: 'COMMIT', id, selectedAt }), week);
  const restoredFree = flowReducer(premium, { type: 'SWITCH_ACCOUNT', tier: 'free', selections: free.selections });
  assert.deepEqual(restoredFree, free);
  const profile = flowReducer(restoredFree, { type: 'OPEN_PROFILE' });
  assert.equal(flowReducer(profile, { type: 'OPEN_STATS' }), profile);
  assert.equal(flowReducer(initialState, { type: 'OPEN_WEEK_PLAN' }), initialState);
});

test('every new Premium initial deck starts with just the single balancing suggestion ahead of the usual three', () => {
  const premiumHome: FlowState = { ...initialState, tier: 'premium' };
  const discovery = flowReducer(premiumHome, { type: 'START_DISCOVERY' });
  const balance = getDemoBalanceSuggestion();
  assert.deepEqual(dishBatch(discovery), [balance.recipeId, ...DEMO_BATCHES.initial]);
  const standard = flowReducer(discovery, { type: 'NEXT' });
  assert.equal(activeRecipeId(standard), DEMO_BATCHES.initial[0]);
  assert.equal(flowReducer(standard, { type: 'DISCOVER_MORE' }), standard);
  const expanded = flowReducer(discovery, { type: 'DISCOVER_MORE' });
  assert.deepEqual(dishBatch(expanded), [balance.recipeId, ...balance.moreRecipeIds, ...DEMO_BATCHES.initial]);
  assert.equal(activeRecipeId(expanded), balance.moreRecipeIds[0]);
  assert.deepEqual(expanded.history, discovery.history);
  assert.deepEqual(expanded.skippedRecipeIds, discovery.skippedRecipeIds);
  assert.deepEqual(expanded.selections, discovery.selections);
  assert.equal(flowReducer(expanded, { type: 'DISCOVER_MORE' }), expanded);
  const intro = flowReducer(expanded, { type: 'PREVIOUS' });
  assert.equal(activeRecipeId(intro), balance.recipeId);
  assert.equal(flowReducer(intro, { type: 'DISCOVER_MORE' }), intro);
  assert.deepEqual(flowReducer(intro, { type: 'NEXT' }), expanded);
  const exhausted = [...balance.moreRecipeIds, ...DEMO_BATCHES.initial].reduce((state, recipeId) => {
    assert.equal(activeRecipeId(state), recipeId);
    return flowReducer(state, { type: 'NEXT' });
  }, expanded);
  assert.equal(exhausted.screen, 'initial');
  assert.equal(exhausted.indexes.initial, dishBatch(exhausted).length);
  assert.equal(flowReducer(exhausted, { type: 'NEXT' }), exhausted);
  const sensory = flowReducer(exhausted, { type: 'CONTINUE' });
  assert.equal(sensory.screen, 'senses');
  assert.deepEqual(flowReducer(sensory, { type: 'BACK' }), exhausted);
  const last = flowReducer(exhausted, { type: 'PREVIOUS' });
  assert.equal(last.balanceExpanded, true);
  assert.equal(activeRecipeId(last), DEMO_BATCHES.initial.at(-1));
  const fresh = flowReducer(sensory, { type: 'START_DISCOVERY' });
  assert.deepEqual(dishBatch(fresh), dishBatch(discovery));
  const free = start();
  assert.equal(flowReducer(free, { type: 'DISCOVER_MORE' }), free);
});

test('the cheaper Premium batch can be selected or exhausted and preserves its route through the hub', () => {
  const chooser = flowReducer(refined(), { type: 'OPEN_RECOVERY' });
  const chooseCheaper = { type: 'CHOOSE_RECOVERY', route: 'cheaper' } as const;
  assert.equal(flowReducer(chooser, chooseCheaper), chooser);
  const cheaper = flowReducer({ ...chooser, tier: 'premium' }, chooseCheaper);
  assert.deepEqual(dishBatch(cheaper), getDemoCheaperBatch());
  const selected = flowReducer(cheaper, { type: 'COMMIT', id, selectedAt });
  assert.equal(selected.selections[0].recipeId, getDemoCheaperBatch()[0]);
  assert.equal(selected.selections[0].source, 'recovery');
  const end = dishBatch(cheaper).reduce(state => flowReducer(state, { type: 'NEXT' }), cheaper);
  assert.equal(end.screen, 'assisted');
  assert.equal(flowReducer(end, { type: 'NEXT' }), end);
  const apology = flowReducer(end, { type: 'CONTINUE' });
  assert.equal(apology.screen, 'exhausted');
  const hub = flowReducer(apology, { type: 'OPEN_HUB' });
  assert.deepEqual(flowReducer(hub, { type: 'BACK' }), apology);
  assert.deepEqual(flowReducer(apology, { type: 'BACK' }), end);
  const last = flowReducer(end, { type: 'PREVIOUS' });
  assert.equal(activeRecipeId(last), getDemoCheaperBatch().at(-1));
  assert.equal(flowReducer(last, { type: 'BACK' }).screen, 'recovery');
});

test('eligible dish cards preview offered swaps and record the chosen variation with its original source', () => {
  const recipeId = 'tomato-pasta';
  const selection = { id, selectedAt, recipeId, source: 'discovery' as const };
  const selections = Array.from({ length: 5 }, (_, index) => ({ ...selection, id: String(index) }));
  const home: FlowState = { ...initialState, tier: 'premium', selections };
  const card = apply(home, { type: 'START_DISCOVERY' }, { type: 'NEXT' });
  const hub = flowReducer(home, { type: 'OPEN_HUB' });
  const preview = flowReducer(hub, { type: 'OPEN_PREVIEW', recipeId });
  const gallery = apply(home, { type: 'OPEN_SETTINGS' }, { type: 'OPEN_LOVED_FOOD' });
  const recovery = assisted('familiar');
  const open = { type: 'OPEN_SWAPS', recipeId, now: Date.parse(selectedAt) } as const;
  assert.equal(flowReducer(start(), open).screen, 'initial');
  const tooFew = { ...card, selections: selections.slice(1) };
  assert.equal(flowReducer(tooFew, open), tooFew);
  assert.equal(flowReducer(card, { ...open, now: Date.parse(selectedAt) + 8 * 86400000 }), card);
  assert.equal(flowReducer(card, { ...open, recipeId: 'mushroom-udon' }), card);
  const variationId = getDemoSwaps(recipeId)[0].recipeId;
  for (const [origin, source] of [
    [card, 'discovery'], [hub, 'hub'], [preview, 'hub'], [gallery, 'loved-food'],
    [{ ...recovery, tier: 'premium', selections }, 'recovery'],
  ] as const) {
    const swaps = flowReducer(origin, open);
    assert.equal(swaps.screen, 'swaps');
    assert.equal(activeRecipeId(swaps), recipeId);
    assert.equal(flowReducer(swaps, { type: 'OPEN_VARIATION', recipeId: 'unoffered' }), swaps);
    const variation = flowReducer(swaps, { type: 'OPEN_VARIATION', recipeId: variationId });
    assert.equal(variation.screen, 'preview');
    assert.equal(activeRecipeId(variation), variationId);
    assert.equal(variation.selections, selections);
    const committed = flowReducer(variation, { type: 'COMMIT', id, selectedAt });
    assert.deepEqual(committed.selections.at(-1), { id, recipeId: variationId, selectedAt, source });
    const restored = apply(committed, { type: 'BACK' }, { type: 'BACK' }, { type: 'BACK' });
    assert.deepEqual(restored, { ...origin, selections: committed.selections });
  }
});
