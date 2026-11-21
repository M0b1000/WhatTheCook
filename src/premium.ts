import { recipeById } from './data';
import type { SelectionRecord } from './flow';

const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

/** The estimate covers all servings in one recipe. */
export function getDemoRecipeCost(recipeId: string): string {
  return pounds.format(recipeById(recipeId).estimatedPence / 100);
}

/** Every Premium discovery run starts with the same illustrative suggestion. */
export function getDemoBalanceSuggestion() {
  return { recipeId: 'crispy-tofu', moreRecipeIds: ['lemon-rice', 'mushroom-udon'] };
}

export function getDemoCheaperBatch(): string[] {
  return ['buttery-noodles', 'tomato-pasta', 'mushroom-rice'];
}

export function getDemoSideIds(recipeId: string, selections: readonly SelectionRecord[] = []): string[] {
  const { sideId } = recipeById(recipeId);
  if (!sideId) return [];
  if (!['tomato-pasta', 'chilli-tomato-pasta', 'mushroom-rice'].includes(recipeId)) return [sideId];

  const sides = [sideId, 'sesame-tofu-bites'];
  // Histories are loaded oldest first, and each new commitment is appended.
  for (let index = selections.length - 1; index >= 0; index--) {
    const pick = selections[index];
    if (pick.source === 'side' && pick.mainRecipeId === recipeId && sides.includes(pick.recipeId)) {
      return [pick.recipeId, ...sides.filter(side => side !== pick.recipeId)];
    }
  }
  return sides;
}

export function getDemoSwaps(recipeId: string): { ingredient: string; recipeId: string }[] {
  switch (recipeId) {
    case 'tomato-pasta':
      return [{ ingredient: 'Swap basil for chilli flakes', recipeId: 'chilli-tomato-pasta' }];
    case 'mushroom-rice':
      return [{ ingredient: 'Swap garlic butter for lemon and herbs', recipeId: 'lemon-rice' }];
    default:
      return [];
  }
}

export function getEligibleSwaps(recipeId: string, selections: readonly SelectionRecord[], now = Date.now()) {
  const swaps = getDemoSwaps(recipeId);
  if (swaps.length === 0) return [];
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const recentPicks = selections.filter(pick => {
    if (pick.recipeId !== recipeId) return false;
    const pickedAt = Date.parse(pick.selectedAt);
    return pickedAt >= weekAgo && pickedAt <= now;
  });
  return recentPicks.length >= 5 ? swaps : [];
}
