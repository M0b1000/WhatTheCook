import { DEMO_BATCHES } from './data';

export type Screen =
  | 'home'
  | 'settings'
  | 'loved-food'
  | 'initial'
  | 'senses'
  | 'tastes'
  | 'refined'
  | 'recovery'
  | 'assisted'
  | 'exhausted'
  | 'hub'
  | 'preview'
  | 'recipe';

export type RecoveryRoute = 'different' | 'easier' | 'familiar' | 'choose';
export type SelectionSource = 'discovery' | 'recovery' | 'hub' | 'side';

export interface SelectionRecord {
  id: string;
  recipeId: string;
  selectedAt: string;
  source: SelectionSource;
}

interface PageState {
  screen: Screen;
  indexes: Record<'initial' | 'senses' | 'tastes' | 'refined' | 'assisted', number>;
  recoveryRoute: RecoveryRoute | null;
  recipePath: string[];
  previewId: string | null;
  search: string;
  category: string;
  tasteCategory: string;
}

export interface NavigationEntry extends PageState {
  previousDiscovery?: { ratings: Record<string, number>; skippedRecipeIds: string[] };
}

export interface FlowState extends PageState {
  history: NavigationEntry[];
  ratings: Record<string, number>;
  skippedRecipeIds: string[];
  selections: SelectionRecord[];
}

export type FlowAction =
  | { type: 'START_DISCOVERY' }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'OPEN_LOVED_FOOD' }
  | { type: 'OPEN_HUB' }
  | { type: 'GO_HOME' }
  | { type: 'NEXT' }
  | { type: 'REJECT' }
  | { type: 'PREVIOUS' }
  | { type: 'NEXT_CUE'; count: number }
  | { type: 'RATE'; cueId: string; value: number }
  | { type: 'CONTINUE' }
  | { type: 'OPEN_RECOVERY' }
  | { type: 'CHOOSE_RECOVERY'; route: RecoveryRoute }
  | { type: 'OPEN_PREVIEW'; recipeId: string }
  | { type: 'COMMIT'; id: string; selectedAt: string }
  | { type: 'CHOOSE_SIDE'; id: string; recipeId: string; selectedAt: string }
  | { type: 'REMOVE_SELECTION'; id: string }
  | { type: 'BACK_TO_MAIN' }
  | { type: 'BACK' }
  | { type: 'DONE' }
  | { type: 'SET_SEARCH'; value: string }
  | { type: 'SET_CATEGORY'; value: string }
  | { type: 'SET_TASTE_CATEGORY'; value: string };

export const initialState: FlowState = {
  screen: 'home',
  history: [],
  indexes: { initial: 0, senses: 0, tastes: 0, refined: 0, assisted: 0 },
  ratings: {},
  skippedRecipeIds: [],
  recoveryRoute: null,
  selections: [],
  recipePath: [],
  previewId: null,
  search: '',
  category: 'All',
  tasteCategory: 'Cuisine',
};

function pageState(state: FlowState): PageState {
  return {
    screen: state.screen,
    indexes: state.indexes,
    recoveryRoute: state.recoveryRoute,
    recipePath: state.recipePath,
    previewId: state.previewId,
    search: state.search,
    category: state.category,
    tasteCategory: state.tasteCategory,
  };
}

function navigate(state: FlowState, destination: Partial<PageState>, startsDiscovery = false): FlowState {
  const previous: NavigationEntry = pageState(state);
  if (startsDiscovery) {
    previous.previousDiscovery = { ratings: state.ratings, skippedRecipeIds: state.skippedRecipeIds };
  }
  return { ...state, ...destination, history: [...state.history, previous] };
}

function goBack(state: FlowState): FlowState {
  const previous = state.history.at(-1);
  if (!previous) return state;
  const { previousDiscovery, ...page } = previous;
  return {
    ...state,
    ...page,
    ...previousDiscovery,
    history: state.history.slice(0, -1),
  };
}

export function dishBatch(state: FlowState): readonly string[] {
  if (state.screen === 'initial') return DEMO_BATCHES.initial;
  if (state.screen === 'refined') return DEMO_BATCHES.refined;
  if (state.screen === 'assisted' && state.recoveryRoute) {
    return DEMO_BATCHES[state.recoveryRoute];
  }
  return [];
}

export function activeRecipeId(state: FlowState): string | null {
  if (state.screen === 'preview') return state.previewId;
  if (state.screen === 'recipe') return state.recipePath.at(-1) ?? null;
  if (state.screen === 'initial' || state.screen === 'refined' || state.screen === 'assisted') {
    return dishBatch(state)[state.indexes[state.screen]] ?? null;
  }
  return null;
}

function nextDish(state: FlowState): FlowState {
  const { screen } = state;
  if (screen !== 'initial' && screen !== 'refined' && screen !== 'assisted') return state;

  const recipeId = activeRecipeId(state);
  const skippedRecipeIds = screen === 'refined' && recipeId && !state.skippedRecipeIds.includes(recipeId)
    ? [...state.skippedRecipeIds, recipeId]
    : state.skippedRecipeIds;

  if (state.indexes[screen] + 1 < dishBatch(state).length) {
    return {
      ...state,
      skippedRecipeIds,
      indexes: { ...state.indexes, [screen]: state.indexes[screen] + 1 },
    };
  }

  // Keep the last valid index so Back can restore the final card.
  return navigate({ ...state, skippedRecipeIds }, {
    screen: screen === 'initial' ? 'senses' : screen === 'refined' ? 'recovery' : 'exhausted',
  });
}

function returnToMain(state: FlowState): FlowState {
  if (state.screen !== 'recipe' || state.recipePath.length < 2) return state;
  return goBack(state);
}

/** All recommendation batches are fixtures. This reducer makes no inference or network requests. */
export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'OPEN_SETTINGS':
      return state.screen === 'home' ? navigate(state, { screen: 'settings' }) : state;
    case 'OPEN_LOVED_FOOD':
      return state.screen === 'settings' ? navigate(state, { screen: 'loved-food' }) : state;
    case 'START_DISCOVERY':
      if (state.screen === 'initial') return state;
      return {
        ...navigate(state, { ...pageState(initialState), screen: 'initial' }, true),
        ratings: {},
        skippedRecipeIds: [],
      };
    case 'OPEN_HUB':
      if (state.screen === 'hub') return state;
      return navigate(state, { screen: 'hub', previewId: null, recipePath: [] });
    case 'GO_HOME':
      if (state.screen === 'home') return state;
      return navigate(state, { screen: 'home', previewId: null, recipePath: [] });
    case 'NEXT':
    case 'REJECT':
      return nextDish(state);
    case 'PREVIOUS': {
      const { screen } = state;
      if (screen !== 'initial' && screen !== 'senses' && screen !== 'tastes' && screen !== 'refined' && screen !== 'assisted') return state;
      if (state.indexes[screen] === 0) return state;
      return { ...state, indexes: { ...state.indexes, [screen]: state.indexes[screen] - 1 } };
    }
    case 'NEXT_CUE': {
      const { screen } = state;
      if ((screen !== 'senses' && screen !== 'tastes') || !Number.isInteger(action.count) || action.count < 1) return state;
      return {
        ...state,
        indexes: { ...state.indexes, [screen]: (state.indexes[screen] + 1) % action.count },
      };
    }
    case 'RATE':
      if ((state.screen !== 'senses' && state.screen !== 'tastes') || !Number.isInteger(action.value) || action.value < 1 || action.value > 5) return state;
      return { ...state, ratings: { ...state.ratings, [action.cueId]: action.value } };
    case 'CONTINUE':
      if (state.screen === 'senses') return navigate(state, { screen: 'tastes' });
      if (state.screen === 'tastes') return navigate(state, { screen: 'refined' });
      return state;
    case 'OPEN_RECOVERY':
      if (state.screen !== 'refined' || state.recoveryRoute) return state;
      return navigate(state, { screen: 'recovery' });
    case 'CHOOSE_RECOVERY':
      if (state.screen !== 'recovery' || state.recoveryRoute) return state;
      return navigate(state, {
        screen: 'assisted',
        recoveryRoute: action.route,
        indexes: { ...state.indexes, assisted: 0 },
      });
    case 'OPEN_PREVIEW':
      if (state.screen !== 'hub') return state;
      return navigate(state, { screen: 'preview', previewId: action.recipeId });
    case 'COMMIT': {
      const source: SelectionSource | null = state.screen === 'initial' || state.screen === 'refined'
        ? 'discovery'
        : state.screen === 'assisted' ? 'recovery' : state.screen === 'preview' ? 'hub' : null;
      const recipeId = activeRecipeId(state);
      if (!source || !recipeId) return state;
      return {
        ...navigate(state, { screen: 'recipe', recipePath: [recipeId] }),
        selections: [...state.selections, { id: action.id, recipeId, selectedAt: action.selectedAt, source }],
      };
    }
    case 'CHOOSE_SIDE':
      if (state.screen !== 'recipe' || !state.recipePath.length || state.recipePath.includes(action.recipeId)) return state;
      return {
        ...navigate(state, { recipePath: [state.recipePath[0], action.recipeId] }),
        selections: [...state.selections, { id: action.id, recipeId: action.recipeId, selectedAt: action.selectedAt, source: 'side' }],
      };
    case 'REMOVE_SELECTION':
      return { ...state, selections: state.selections.filter(record => record.id !== action.id) };
    case 'BACK_TO_MAIN':
      return returnToMain(state);
    case 'BACK':
      return goBack(state);
    case 'DONE':
      return state.screen === 'recipe' ? { ...initialState, selections: state.selections } : state;
    case 'SET_SEARCH':
      return { ...state, search: action.value };
    case 'SET_CATEGORY':
      return { ...state, category: action.value };
    case 'SET_TASTE_CATEGORY':
      return { ...state, tasteCategory: action.value, indexes: { ...state.indexes, tastes: 0 } };
  }
}
