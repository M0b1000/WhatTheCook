import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_BATCHES } from './data';
import { activeRecipeId, flowReducer, initialState, type FlowAction, type FlowState, type RecoveryRoute } from './flow';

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

test('Home routes separate discovery from the shared manual hub', () => {
  assert.equal(start().screen, 'initial');
  const hub = flowReducer(initialState, { type: 'OPEN_HUB' });
  assert.equal(hub.screen, 'hub');
  assert.deepEqual(hub.selections, []);
  assert.equal(activeRecipeId(hub), null);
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
    assert.equal(flowReducer(state, { type: 'BACK' }), state);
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
  test(`Back from exhausted ${route} recovery restores the last dish without starting another route`, () => {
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
    assert.deepEqual(restored, { ...state, screen: 'assisted' });

    const otherRoute = route === 'choose' ? 'different' : 'choose';
    assert.equal(flowReducer(restored, { type: 'BACK' }), restored);
    assert.equal(flowReducer(restored, { type: 'OPEN_RECOVERY' }), restored);
    assert.equal(flowReducer(restored, { type: 'CHOOSE_RECOVERY', route: otherRoute }), restored);
    assert.deepEqual(flowReducer(restored, { type: 'REJECT' }), state);

    const committed = flowReducer(restored, { type: 'COMMIT', selectedAt });
    assert.equal(committed.screen, 'recipe');
    assert.equal(activeRecipeId(committed), lastRecipeId);
    assert.deepEqual(committed.selections, [{ recipeId: lastRecipeId, selectedAt, source: 'recovery' }]);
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

test('all explicit dish commitments open the shared recipe immediately and record one selection', () => {
  const preview = apply(initialState,
    { type: 'OPEN_HUB' },
    { type: 'OPEN_PREVIEW', recipeId: DEMO_BATCHES.initial[0] },
  );
  const examples = [
    { state: start(), source: 'discovery' },
    { state: refined(), source: 'discovery' },
    { state: assisted('different'), source: 'recovery' },
    { state: assisted('choose'), source: 'recovery' },
    { state: preview, source: 'hub' },
  ];
  for (const example of examples) {
    const recipeId = activeRecipeId(example.state);
    const recipe = flowReducer(example.state, { type: 'COMMIT', selectedAt });
    assert.equal(recipe.screen, 'recipe');
    assert.equal(activeRecipeId(recipe), recipeId);
    assert.deepEqual(recipe.selections, [{ recipeId, selectedAt, source: example.source }]);
    assert.equal(flowReducer(recipe, { type: 'COMMIT', selectedAt }), recipe, 'A repeated click cannot duplicate the selection.');
    assert.equal(flowReducer(recipe, { type: 'BACK' }), recipe, 'The recipe stays open until an explicit exit.');
  }
});

test('choosing a side opens its recipe and returning to the main does not record another selection', () => {
  const main = flowReducer(start(), { type: 'COMMIT', selectedAt });
  const sideId = 'demo-side';
  const sideAction: FlowAction = { type: 'CHOOSE_SIDE', recipeId: sideId, selectedAt: '2026-11-12T18:31:00.000Z' };
  const side = flowReducer(main, sideAction);
  assert.equal(side.screen, 'recipe');
  assert.equal(activeRecipeId(side), sideId);
  assert.deepEqual(side.recipePath, [activeRecipeId(main), sideId]);
  assert.deepEqual(side.selections[1], { recipeId: sideId, selectedAt: sideAction.selectedAt, source: 'side' });
  assert.equal(flowReducer(side, sideAction), side);
  const restored = flowReducer(side, { type: 'BACK_TO_MAIN' });
  assert.equal(activeRecipeId(restored), activeRecipeId(main));
  assert.equal(restored.selections.length, 2);
  assert.equal(flowReducer(side, { type: 'BACK' }).recipePath.length, 1);
});

test('Done ends choosing without requiring a side or recording cooking or consumption', () => {
  const recipe = flowReducer(start(), { type: 'COMMIT', selectedAt });
  const home = flowReducer(recipe, { type: 'DONE' });
  assert.equal(home.screen, 'home');
  assert.deepEqual(home.recipePath, []);
  assert.deepEqual(home.selections, recipe.selections);
  assert.deepEqual(Object.keys(home.selections[0]).sort(), ['recipeId', 'selectedAt', 'source']);
});

test('a new discovery resets its session while preserving previous selection records', () => {
  const previous = apply(assisted('easier'), { type: 'COMMIT', selectedAt }, { type: 'DONE' });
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
