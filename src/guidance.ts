import { activeRecipeId, type FlowState } from './flow';

export interface GuideStep {
  selector: string;
  title: string;
  description: string;
}

export interface GuideGroup {
  id: string;
  steps: readonly GuideStep[];
  /** Optional features are introduced only after their first control enters the viewport. */
  onEncounter?: boolean;
}

const dishDeck: GuideGroup = {
  id: 'dish-deck',
  steps: [
    { selector: '.playing-card:not([data-at-end]) .card-photo', title: 'Explore the deck', description: 'Swipe left to explore. Swipe right to revisit.' },
    { selector: '[data-guide="dish-commit"]', title: 'Found your meal?', description: 'Choose Let’s cook it to open the recipe and save your pick. Browsing never chooses a dish for you.' },
  ],
};

const senses: GuideGroup = {
  id: 'senses',
  steps: [
    { selector: '.playing-card .rating-field', title: 'Rate what appeals', description: 'Rate each flavour or texture from 1 to 5. You can like several things and leave others unrated.' },
    { selector: '[data-guide="cue-next"]', title: 'Ready for the next step?', description: 'Move on to cuisines and ingredients whenever you’re ready. You don’t need to rate every card.' },
  ],
};

const tastes: GuideGroup = {
  id: 'tastes',
  steps: [
    { selector: '.taste-tabs', title: 'Mix and match your preferences', description: 'Explore cuisines, proteins and ingredients. Your ratings stay with you when you switch categories.' },
    { selector: '[data-guide="cue-next"]', title: 'Find your dishes', description: 'Ready for recommendations? Find my dishes takes you to the refined picks. Rating every card is optional.' },
  ],
};

const preview: GuideGroup = {
  id: 'hub-preview',
  steps: [{ selector: '[data-guide="preview-commit"]', title: 'Have a look before you choose', description: 'This is a preview. Choose Let’s cook it to save your pick, or go Back to keep browsing.' }],
};

const recovery: GuideGroup = {
  id: 'recovery',
  steps: [{ selector: '.recovery-options', title: 'Try another direction', description: 'Choose a direction based on how you feel or what you fancy. Prefer to browse yourself? I’ll do it myself opens the recipe hub.' }],
};

const premiumGroups = {
  balance: { id: 'balance', onEncounter: true, steps: [
    { selector: '.playing-card:has([data-guide="discover-more"])', title: 'Balance your week', description: 'This card suggests a dish to help balance your recent picks and bring more variety to your week.' },
    { selector: '[data-guide="discover-more"]', title: 'Discover more balancing options', description: 'Choose Discover more to add more balancing options to this deck. Your usual recommendations stay underneath.' },
  ] },
  prices: { id: 'prices', onEncounter: true, steps: [{ selector: '[data-guide="recipe-price"]', title: 'A price for the whole recipe', description: 'This estimate covers the whole recipe, not one portion. Check the serving count alongside it.' }] },
  spice: { id: 'spice', onEncounter: true, steps: [{ selector: '[data-guide="spice"]', title: 'Try a familiar dish with a twist', description: 'Spice it up offers ingredient swaps for a dish you’ve picked often. Preview a swap before choosing it.' }] },
  sides: { id: 'sides', onEncounter: true, steps: [{ selector: '[data-guide="side-preview"]', title: 'Fancy a side?', description: 'Preview a side, then choose Let’s cook it to add it. Go Back to your main recipe to explore another.' }] },
  weekly: { id: 'weekly', onEncounter: true, steps: [
    { selector: '.weekly-plan-header h1', title: 'Your week at a glance', description: 'Browse seven days of breakfast, lunch and dinner. This plan is view-only.' },
    { selector: '.weekly-plan-download:not(:disabled)', title: 'Keep your week handy', description: 'Save all seven days as one PNG image to keep on your phone or computer.' },
  ] },
  stats: { id: 'stats', onEncounter: true, steps: [{ selector: '.variety-score', title: 'Your choices, at a glance', description: 'Top meals count your saved picks. The variety score is a fixed demo example, not a record of meals cooked.' }] },
} satisfies Record<string, GuideGroup>;

/** Eligibility follows the current screen; the guide never navigates or selects on the user's behalf. */
export function guideGroups(state: FlowState): GuideGroup[] {
  const groups: GuideGroup[] = [];
  const dishScreen = state.screen === 'initial' || state.screen === 'refined' || state.screen === 'assisted';
  if (dishScreen && activeRecipeId(state) && state.recoveryRoute !== 'choose') groups.push(dishDeck);
  if (state.screen === 'senses') groups.push(senses);
  if (state.screen === 'tastes') groups.push(tastes);
  if (state.screen === 'preview' && state.previewSource === 'hub') groups.push(preview);
  if (state.screen === 'recovery') groups.push(recovery);
  if (state.tier !== 'premium') return groups;

  if (state.screen === 'initial' && state.indexes.initial === 0 && !state.balanceExpanded) groups.push(premiumGroups.balance);
  if (dishScreen || ['hub', 'preview', 'recipe'].includes(state.screen)) groups.push(premiumGroups.prices);
  if (dishScreen || ['hub', 'preview', 'recipe', 'loved-food'].includes(state.screen)) groups.push(premiumGroups.spice);
  if (state.screen === 'recipe' && state.sideIds.length > 0) groups.push(premiumGroups.sides);
  if (state.screen === 'week-plan') groups.push(premiumGroups.weekly);
  if (state.screen === 'stats') groups.push(premiumGroups.stats);
  return groups;
}
