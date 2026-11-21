import { recipeById } from './data';
import type { SelectionRecord } from './flow';

/** The frontend demo uses a fixed sample until the profile supplies a variety score. */
export function getDemoVarietyScore(): number {
  return 72;
}

export function getTopMeals(selections: SelectionRecord[]) {
  const counts = new Map<string, number>();
  for (const { recipeId } of selections) counts.set(recipeId, (counts.get(recipeId) ?? 0) + 1);
  return Array.from(counts, ([recipeId, picks]) => ({ recipe: recipeById(recipeId), picks }))
    .sort((a, b) => b.picks - a.picks || a.recipe.name.localeCompare(b.recipe.name));
}
