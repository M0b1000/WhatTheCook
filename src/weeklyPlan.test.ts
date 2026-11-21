import assert from 'node:assert/strict';
import test from 'node:test';
import type { SelectionRecord, SelectionSource } from './flow';
import { getDemoWeeklyPlan } from './weeklyPlan';

function pick(recipeId: string, hour: number, source: SelectionSource = 'hub'): SelectionRecord {
  return { id: `pick-${hour}`, recipeId, selectedAt: new Date(Date.UTC(2026, 10, 21, hour)).toISOString(), source };
}

function tuesdayLunch(selections: SelectionRecord[]) {
  const plan = getDemoWeeklyPlan(selections);
  return plan.find(day => day.day === 'Tuesday')?.meals.find(meal => meal.slot === 'Lunch');
}

test('Tuesday lunch uses the most recent chosen pasta dish within the sample time preference', () => {
  const choices = [pick('buttery-noodles', 9), pick('tomato-pasta', 6), pick('beef-ragu', 10)];
  assert.equal(tuesdayLunch(choices)?.name, 'Garlic butter noodles');
});

test('Tuesday lunch keeps its fallback when history is empty or has no suitable main', () => {
  assert.equal(tuesdayLunch([])?.name, 'Tomato & garlic pasta');
  assert.equal(tuesdayLunch([
    pick('crispy-tofu', 9), pick('crunchy-cucumber', 10, 'side'), pick('beef-ragu', 12),
  ])?.name, 'Tomato & garlic pasta');
});
