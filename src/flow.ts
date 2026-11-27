import { DEMO_BATCHES } from './data';
import { getDemoBalanceSuggestion, getDemoCheaperBatch, getDemoSideIds, getDemoSwaps, getEligibleSwaps } from './premium';

export type Screen =
  | 'home'
  | 'premium-comparison'
  | 'settings'
  | 'profile'
  | 'stats'
  | 'week-plan'
  | 'loved-food'
  | 'initial'
  | 'senses'
  | 'tastes'
  | 'refined'
  | 'recovery'
  | 'assisted'
  | 'exhausted'
  | 'hub'
  | 'swaps'
  | 'preview'
  | 'recipe';

export type DemoTier = 'free' | 'premium';
export type RecoveryRoute = 'different' | 'easier' | 'familiar' | 'choose' | 'cheaper';
export type SelectionSource = 'discovery' | 'recovery' | 'hub' | 'side' | 'loved-food';

export interface SelectionRecord {
  id: string;
  recipeId: string;
  selectedAt: string;
  source: SelectionSource;
  mainRecipeId?: string;
}

interface PageState {
  screen: Screen;
  homeChoicesOpen: boolean;
  indexes: Record<'initial' | 'senses' | 'tastes' | 'refined' | 'assisted', number>;
  recoveryRoute: RecoveryRoute | null;
  recipePath: string[];
  sideIds: string[];
  previewId: string | null;
  previewSource: SelectionSource;
  balanceExpanded: boolean;
  search: string;
  category: string;
  tasteCategory: string;
}

export interface NavigationEntry extends PageState {
  previousDiscovery?: { ratings: Record<string, number>; skippedRecipeIds: string[] };
}

export interface FlowState extends PageState {
  tier: DemoTier;
  history: NavigationEntry[];
  ratings: Record<string, number>;
  skippedRecipeIds: string[];
  selections: SelectionRecord[];
}

export type FlowAction =
  | { type: 'OPEN_HOME_CHOICES' }
  | { type: 'START_DISCOVERY' }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'OPEN_PREMIUM_COMPARISON' }
  | { type: 'SWITCH_ACCOUNT'; tier: DemoTier; selections: SelectionRecord[] }
  | { type: 'OPEN_PROFILE' }
  | { type: 'OPEN_STATS' }
  | { type: 'OPEN_WEEK_PLAN' }
  | { type: 'DISCOVER_MORE' }
  | { type: 'OPEN_LOVED_FOOD' }
  | { type: 'OPEN_HUB' }
  | { type: 'GO_HOME' }
  | { type: 'NEXT' }
  | { type: 'REJECT' }
  | { type: 'PREVIOUS' }
  | { type: 'NEXT_CUE'; count: number }
  | { type: 'RESTART_CUES' }
  | { type: 'RATE'; cueId: string; value: number }
  | { type: 'CONTINUE' }
  | { type: 'OPEN_RECOVERY' }
  | { type: 'CHOOSE_RECOVERY'; route: RecoveryRoute }
  | { type: 'OPEN_PREVIEW'; recipeId: string }
  | { type: 'OPEN_SWAPS'; recipeId: string; now: number }
  | { type: 'OPEN_VARIATION'; recipeId: string }
  | { type: 'OPEN_SIDE_PREVIEW'; recipeId: string }
  | { type: 'COMMIT'; id: string; selectedAt: string }
  | { type: 'REMOVE_SELECTION'; id: string }
  | { type: 'BACK' }
  | { type: 'DONE' }
  | { type: 'SET_SEARCH'; value: string }
  | { type: 'SET_CATEGORY'; value: string }
  | { type: 'SET_TASTE_CATEGORY'; value: string };

export const initialState: FlowState = {
  tier: 'free',
  screen: 'home',
  homeChoicesOpen: false,
  history: [],
  indexes: { initial: 0, senses: 0, tastes: 0, refined: 0, assisted: 0 },
  ratings: {},
  skippedRecipeIds: [],
  recoveryRoute: null,
  selections: [],
  recipePath: [],
  sideIds: [],
  previewId: null,
  previewSource: 'hub',
  balanceExpanded: false,
  search: '',
  category: 'All',
  tasteCategory: 'Cuisine',
};

function pageState(state: FlowState): PageState {
  return {
    screen: state.screen,
    homeChoicesOpen: state.homeChoicesOpen,
    indexes: state.indexes,
    recoveryRoute: state.recoveryRoute,
    recipePath: state.recipePath,
    sideIds: state.sideIds,
    previewId: state.previewId,
    previewSource: state.previewSource,
    balanceExpanded: state.balanceExpanded,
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
  if (state.screen === 'initial' && state.tier === 'premium') {
    const balance = getDemoBalanceSuggestion();
    const extra = state.balanceExpanded ? balance.moreRecipeIds : [];
    return [balance.recipeId, ...extra, ...DEMO_BATCHES.initial];
  }
  if (state.screen === 'initial') return DEMO_BATCHES.initial;
  if (state.screen === 'refined') return DEMO_BATCHES.refined;
  if (state.screen === 'assisted' && state.recoveryRoute) {
    if (state.recoveryRoute === 'cheaper') return getDemoCheaperBatch();
    return DEMO_BATCHES[state.recoveryRoute];
  }
  return [];
}

export function activeRecipeId(state: FlowState): string | null {
  if (state.screen === 'preview' || state.screen === 'swaps') return state.previewId;
  if (state.screen === 'recipe') return state.recipePath.at(-1) ?? null;
  if (state.screen === 'initial' || state.screen === 'refined' || state.screen === 'assisted') {
    return dishBatch(state)[state.indexes[state.screen]] ?? null;
  }
  return null;
}

function nextDish(state: FlowState): FlowState {
  const { screen } = state;
  if (screen !== 'initial' && screen !== 'refined' && screen !== 'assisted') return state;
  if (screen === 'assisted' && state.recoveryRoute === 'choose') return state;
  if (state.indexes[screen] >= dishBatch(state).length) return state;

  const recipeId = activeRecipeId(state);
  const skippedRecipeIds = screen === 'refined' && recipeId && !state.skippedRecipeIds.includes(recipeId)
    ? [...state.skippedRecipeIds, recipeId]
    : state.skippedRecipeIds;

  // The index just beyond the final dish represents the end frame, including in Back history.
  return {
    ...state,
    skippedRecipeIds,
    indexes: { ...state.indexes, [screen]: state.indexes[screen] + 1 },
  };
}

function selectionSource(state: FlowState): SelectionSource | null {
  if (state.screen === 'initial' || state.screen === 'refined') return 'discovery';
  if (state.screen === 'assisted') return 'recovery';
  if (state.screen === 'preview') return state.previewSource;
  return null;
}

function offersSide(state: FlowState, recipeId: string): boolean {
  return state.screen === 'recipe' && state.sideIds.includes(recipeId);
}

/** All recommendation batches are fixtures. This reducer makes no inference or network requests. */
export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'OPEN_HOME_CHOICES':
      return state.screen === 'home' && !state.homeChoicesOpen ? { ...state, homeChoicesOpen: true } : state;
    case 'OPEN_SETTINGS':
      return state.screen === 'home' ? navigate(state, { screen: 'settings' }) : state;
    case 'OPEN_PREMIUM_COMPARISON':
      return state.tier === 'free' && state.screen !== 'premium-comparison'
        ? navigate(state, { screen: 'premium-comparison' }) : state;
    case 'SWITCH_ACCOUNT':
      if (state.screen === 'premium-comparison' && state.tier === 'free' && action.tier === 'premium') {
        return { ...initialState, tier: action.tier, selections: action.selections };
      }
      if (state.screen !== 'settings' || state.tier === action.tier) return state;
      return navigate({ ...initialState, homeChoicesOpen: state.homeChoicesOpen, tier: action.tier, selections: action.selections }, { screen: 'settings' });
    case 'OPEN_PROFILE':
      return state.screen === 'settings' ? navigate(state, { screen: 'profile' }) : state;
    case 'OPEN_STATS':
      return state.tier === 'premium' && state.screen === 'profile' ? navigate(state, { screen: 'stats' }) : state;
    case 'OPEN_WEEK_PLAN':
      return state.tier === 'premium' && state.screen === 'home' ? navigate(state, { screen: 'week-plan' }) : state;
    case 'DISCOVER_MORE':
      if (state.tier !== 'premium' || state.screen !== 'initial' || state.indexes.initial !== 0 || state.balanceExpanded) return state;
      return nextDish({ ...state, balanceExpanded: true });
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
      if (state.screen === 'home') return state.homeChoicesOpen ? { ...state, homeChoicesOpen: false } : state;
      return navigate(state, { screen: 'home', homeChoicesOpen: false, previewId: null, recipePath: [] });
    case 'NEXT':
      return nextDish(state);
    case 'REJECT':
      return state.screen === 'assisted' && state.recoveryRoute === 'choose'
        ? navigate(state, { screen: 'exhausted' }) : state;
    case 'PREVIOUS': {
      const { screen } = state;
      if (screen !== 'initial' && screen !== 'senses' && screen !== 'tastes' && screen !== 'refined' && screen !== 'assisted') return state;
      if (state.indexes[screen] === 0) return state;
      return { ...state, indexes: { ...state.indexes, [screen]: state.indexes[screen] - 1 } };
    }
    case 'NEXT_CUE': {
      const { screen } = state;
      if ((screen !== 'senses' && screen !== 'tastes') || !Number.isInteger(action.count) || action.count < 1) return state;
      if (state.indexes[screen] >= action.count) return state;
      return {
        ...state,
        indexes: { ...state.indexes, [screen]: state.indexes[screen] + 1 },
      };
    }
    case 'RESTART_CUES': {
      const { screen } = state;
      if (screen !== 'senses' && screen !== 'tastes') return state;
      return { ...state, indexes: { ...state.indexes, [screen]: 0 } };
    }
    case 'RATE':
      if ((state.screen !== 'senses' && state.screen !== 'tastes') || !Number.isInteger(action.value) || action.value < 1 || action.value > 5) return state;
      return { ...state, ratings: { ...state.ratings, [action.cueId]: action.value } };
    case 'CONTINUE':
      if (state.screen === 'senses') return navigate(state, { screen: 'tastes' });
      if (state.screen === 'tastes') return navigate(state, { screen: 'refined' });
      if ((state.screen === 'initial' || state.screen === 'refined' || state.screen === 'assisted')
        && state.indexes[state.screen] === dishBatch(state).length) {
        return navigate(state, {
          screen: state.screen === 'initial' ? 'senses' : state.screen === 'refined' ? 'recovery' : 'exhausted',
        });
      }
      return state;
    case 'OPEN_RECOVERY':
      if (state.screen !== 'refined' || state.recoveryRoute) return state;
      return navigate(state, { screen: 'recovery' });
    case 'CHOOSE_RECOVERY':
      if (state.screen !== 'recovery' || state.recoveryRoute) return state;
      if (action.route === 'cheaper' && state.tier !== 'premium') return state;
      return navigate(state, {
        screen: 'assisted',
        recoveryRoute: action.route,
        indexes: { ...state.indexes, assisted: 0 },
      });
    case 'OPEN_PREVIEW':
      if (state.screen !== 'hub') return state;
      return navigate(state, { screen: 'preview', previewId: action.recipeId, previewSource: 'hub', recipePath: [] });
    case 'OPEN_SIDE_PREVIEW':
      if (!offersSide(state, action.recipeId)) return state;
      return navigate(state, { screen: 'preview', previewId: action.recipeId, previewSource: 'side' });
    case 'OPEN_SWAPS': {
      if (state.tier !== 'premium' || !getEligibleSwaps(action.recipeId, state.selections, action.now).length) return state;
      let source = selectionSource(state);
      if (state.screen === 'hub') source = 'hub';
      else if (state.screen === 'loved-food') source = 'loved-food';
      else if (offersSide(state, action.recipeId)) source = 'side';
      else if (activeRecipeId(state) !== action.recipeId) return state;
      if (!source) return state;
      return navigate(state, { screen: 'swaps', previewId: action.recipeId, previewSource: source });
    }
    case 'OPEN_VARIATION':
      if (state.screen !== 'swaps' || !state.previewId || !getDemoSwaps(state.previewId).some(swap => swap.recipeId === action.recipeId)) return state;
      return navigate(state, { screen: 'preview', previewId: action.recipeId });
    case 'COMMIT': {
      const source = selectionSource(state);
      const recipeId = activeRecipeId(state);
      if (!source || !recipeId) return state;
      const selection: SelectionRecord = { id: action.id, recipeId, selectedAt: action.selectedAt, source };
      const recipePath = source === 'side' ? [state.recipePath[0], recipeId] : [recipeId];
      if (source === 'side') selection.mainRecipeId = state.recipePath[0];
      const sideIds = state.tier === 'premium' && source !== 'side' ? getDemoSideIds(recipeId, state.selections) : [];
      return {
        ...navigate(state, { screen: 'recipe', recipePath, sideIds }),
        selections: [...state.selections, selection],
      };
    }
    case 'REMOVE_SELECTION':
      return { ...state, selections: state.selections.filter(record => record.id !== action.id) };
    case 'BACK':
      return goBack(state);
    case 'DONE':
      return state.screen === 'recipe' ? { ...initialState, tier: state.tier, selections: state.selections } : state;
    case 'SET_SEARCH':
      return { ...state, search: action.value };
    case 'SET_CATEGORY':
      return { ...state, category: action.value };
    case 'SET_TASTE_CATEGORY':
      return { ...state, tasteCategory: action.value, indexes: { ...state.indexes, tastes: 0 } };
  }
}
