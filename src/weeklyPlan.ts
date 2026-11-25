import { recipeById } from './data';
import type { SelectionRecord } from './flow';
import { getDemoRecipeCost } from './premium';

type PlanDish = {
  name: string;
  cost: string;
  minutes: number;
  servings: number;
};

export type PlanMeal = PlanDish & { slot: 'Breakfast' | 'Lunch' | 'Dinner' };
export type PlanDay = { day: string; meals: PlanMeal[] };

const oats: PlanDish = { name: 'Apple & cinnamon oats', cost: '£1.80', minutes: 10, servings: 2 };
const toast: PlanDish = { name: 'Scrambled eggs on toast', cost: '£2.35', minutes: 12, servings: 2 };
const yoghurt: PlanDish = { name: 'Berry yoghurt bowls', cost: '£2.70', minutes: 5, servings: 2 };
const pancakes: PlanDish = { name: 'Banana oat pancakes', cost: '£2.10', minutes: 20, servings: 2 };
const favouriteLunch = { day: 'Tuesday', category: 'Pasta', maxMinutes: 20 };

const sampleWeek: [string, PlanDish, string, string][] = [
  ['Monday', oats, 'mushroom-rice', 'tomato-pasta'],
  ['Tuesday', yoghurt, 'tomato-pasta', 'mushroom-udon'],
  ['Wednesday', toast, 'lemon-rice', 'crispy-tofu'],
  ['Thursday', oats, 'crispy-tofu', 'buttery-noodles'],
  ['Friday', yoghurt, 'lemon-rice', 'mushroom-rice'],
  ['Saturday', pancakes, 'buttery-noodles', 'mushroom-udon'],
  ['Sunday', toast, 'mushroom-rice', 'crispy-tofu'],
];

function planDish(recipeId: string): PlanDish {
  const { name, minutes, servings } = recipeById(recipeId);
  return { name, minutes, servings, cost: getDemoRecipeCost(recipeId) };
}

/** The sample profile has time for a quick pasta lunch on Tuesday. */
export function getDemoWeeklyPlan(selections: readonly SelectionRecord[]): PlanDay[] {
  const recentFirst = [...selections].sort((a, b) => b.selectedAt.localeCompare(a.selectedAt));
  const favourite = recentFirst.find(selection => {
    const recipe = recipeById(selection.recipeId);
    return selection.source !== 'side' && recipe.category === favouriteLunch.category
      && recipe.minutes <= favouriteLunch.maxMinutes;
  });
  return sampleWeek.map(([day, breakfast, lunchId, dinnerId]) => ({
    day,
    meals: [
      { slot: 'Breakfast', ...breakfast },
      { slot: 'Lunch', ...planDish(day === favouriteLunch.day && favourite ? favourite.recipeId : lunchId) },
      { slot: 'Dinner', ...planDish(dinnerId) },
    ],
  }));
}

/** Draws the same 21 meals shown on screen, including meals below the viewport. */
export async function createWeeklyPlanPng(plan: PlanDay[]): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  const cardHeight = 296;
  const gap = 15;
  const top = 174;
  canvas.width = 860;
  canvas.height = top + plan.length * (cardHeight + gap) + 15;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The weekly plan image could not be created.');

  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--page-background').trim();
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '900 26px Nunito, sans-serif';
  ctx.fillStyle = '#ffe16b';
  ctx.fillText('WhatTheCook', 34, 46);
  ctx.font = '900 52px Nunito, sans-serif';
  ctx.fillStyle = '#fff8e8';
  ctx.fillText('plan my week!', 32, 104);
  ctx.font = '600 24px Nunito, sans-serif';
  ctx.fillStyle = '#c1beb6';
  ctx.fillText('Demo menu · Estimated prices for the whole recipe', 34, 145);

  plan.forEach(({ day, meals }, index) => {
    const y = top + index * (cardHeight + gap);
    ctx.beginPath();
    ctx.roundRect(24, y, canvas.width - 48, cardHeight, 24);
    ctx.fillStyle = '#222427';
    ctx.fill();
    ctx.strokeStyle = '#666665';
    ctx.stroke();
    ctx.font = '900 36px Nunito, sans-serif';
    ctx.fillStyle = '#ffe16b';
    ctx.fillText(day, 48, y + 47);

    meals.forEach((meal, row) => {
      const baseline = y + 94 + row * 75;
      ctx.font = '800 24px Nunito, sans-serif';
      ctx.fillStyle = '#c1beb6';
      ctx.fillText(meal.slot, 48, baseline);
      ctx.font = '900 31px Nunito, sans-serif';
      ctx.fillStyle = '#fff8e8';
      ctx.fillText(meal.name, 207, baseline, 490);
      ctx.fillStyle = '#b5e763';
      ctx.textAlign = 'right';
      ctx.fillText(meal.cost, canvas.width - 50, baseline);
      ctx.textAlign = 'left';
      ctx.font = '600 23px Nunito, sans-serif';
      ctx.fillStyle = '#c1beb6';
      ctx.fillText(`${meal.minutes} min · Serves ${meal.servings}`, 208, baseline + 28);
    });
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The weekly plan image could not be saved.')), 'image/png');
  });
}
