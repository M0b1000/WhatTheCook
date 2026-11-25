import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { DemoTier } from '../flow';
import chefBody from '../assets/chef/body.webp';
import freeHat from '../assets/chef/free-hat.webp';
import premiumHat from '../assets/chef/premium-hat.webp';
import './chef-dashboard.css';

type MealRoute = 'START_DISCOVERY' | 'OPEN_HUB' | 'OPEN_WEEK_PLAN';

const mealChoices: { route: MealRoute; label: string }[] = [
  { route: 'START_DISCOVERY', label: 'what should I cook?' },
  { route: 'OPEN_HUB', label: 'I know what to cook!' },
  { route: 'OPEN_WEEK_PLAN', label: 'plan my week!' },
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

  function openChoices(event: MouseEvent<HTMLButtonElement>) {
    keyboardOpen.current = event.detail === 0;
    setReveal(true);
    onOpen();
  }

  return <section className="chef-dashboard" data-tier={tier} data-open={open} aria-label="Meal choices">
    <div className="chef-seam">
      <div className="chef-figure">
        <div className="chef-art">
          <img className="chef-body" src={chefBody} alt="" width={768} height={1290} draggable={false} />
          <img className="chef-hat" src={premium ? premiumHat : freeHat} alt="" width={768} height={1290} draggable={false} />
        </div>
        {!open && <button type="button" className="chef-trigger" aria-label="Open meal choices"
          aria-expanded={false} aria-controls="chef-routes" onClick={openChoices} />}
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
    {!open && <div className="chef-invitation">
      <button type="button" className="chef-cloud" aria-controls="chef-routes" aria-expanded={false} onClick={openChoices}>
        <span className="chef-cloud-shape"><span>whats on<br />your mind?</span></span>
      </button>
      <span className="chef-invitation-arrow" aria-hidden="true"><span>
        <svg viewBox="0 0 64 32" focusable="false">
          <path d="M3 16 Q32 -1 60 16 M54 2 L60 16 L45 18" vectorEffect="non-scaling-stroke" />
        </svg>
      </span></span>
    </div>}
  </section>;
}
