import { useEffect, useRef, useState } from 'react';
import type { DemoTier } from '../flow';
import freeBody from '../assets/chef/free-body.webp';
import freeHat from '../assets/chef/free-hat.webp';
import premiumBody from '../assets/chef/premium-body.webp';
import premiumHat from '../assets/chef/premium-hat.webp';
import './chef-dashboard.css';

type MealRoute = 'START_DISCOVERY' | 'OPEN_HUB' | 'OPEN_WEEK_PLAN';

const mealChoices: { route: MealRoute; label: string }[] = [
  { route: 'START_DISCOVERY', label: 'WhatTheCook?' },
  { route: 'OPEN_HUB', label: 'JustCookIt!' },
  { route: 'OPEN_WEEK_PLAN', label: 'Plan the week' },
];

export function ChefDashboard({ tier, open, onOpen, onRoute }: {
  tier: DemoTier;
  open: boolean;
  onOpen: () => void;
  onRoute: (route: MealRoute) => void;
}) {
  const [reveal, setReveal] = useState(false);
  const keyboardOpen = useRef(false);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const premium = tier === 'premium';
  useEffect(() => {
    if (open && keyboardOpen.current) {
      firstChoice.current?.focus({ preventScroll: true });
      keyboardOpen.current = false;
    }
  }, [open]);

  return <section className="chef-dashboard" data-tier={tier} data-open={open} aria-label="Meal choices">
    <div className="chef-seam">
      <div className="chef-figure">
        <img className="chef-body" src={premium ? premiumBody : freeBody} alt="" width={768} height={1290} draggable={false} />
        <img className="chef-hat" src={premium ? premiumHat : freeHat} alt="" width={768} height={1290} draggable={false} />
        {!open && <button type="button" className="chef-trigger" aria-label="Open meal choices"
          aria-expanded={false} aria-controls="chef-routes" onClick={event => {
            keyboardOpen.current = event.detail === 0;
            setReveal(true);
            onOpen();
          }} />}
      </div>
      <nav className="chef-choices" id="chef-routes" aria-label="Meal routes" hidden={!open} data-reveal={reveal}>
        {mealChoices.filter(choice => premium || choice.route !== 'OPEN_WEEK_PLAN').map((choice, index) =>
          <button type="button" className="chef-choice" data-route={choice.route} key={choice.route}
            ref={index === 0 ? firstChoice : undefined} onClick={() => onRoute(choice.route)}>
            <span className="chef-choice-label">{choice.label}</span>
          </button>
        )}
      </nav>
    </div>
  </section>;
}
