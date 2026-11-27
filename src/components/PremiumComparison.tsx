import type { RefObject } from 'react';
import premiumHat from '../assets/chef/premium-hat.webp';
import { Icon } from './Artwork';
import './premium-comparison.css';

const sharedFeatures = [
  { name: 'Meal discovery', detail: 'Explore dishes, rate flavours and ingredients, and get help choosing.' },
  { name: 'Recipe hub', detail: 'Browse categories and search for a dish you have in mind.' },
  { name: 'Full recipes', detail: 'Ingredients, method, servings and nutrition information.' },
  { name: 'Loved food', detail: 'Keep your chosen dishes together and remove picks any time.' },
];

const premiumFeatures = [
  { name: 'Spice it up', detail: 'Try an offered ingredient swap after picking a dish five times in seven days.' },
  { name: 'Balance my week', detail: 'Explore extra suggestions to bring variety to your recent picks.' },
  { name: 'Side dishes', detail: 'Add optional sides to your chosen main. Preview each before choosing.' },
  { name: 'Weekly plan', detail: 'View seven days of breakfast, lunch and dinner. Save the whole week as a PNG.' },
  { name: 'Budget mode', detail: 'See whole-recipe cost estimates and explore “Something cheaper”.' },
  { name: 'Your cooking stats', detail: 'See your most-picked meals and an illustrative variety score.' },
];

function PremiumHat() {
  return <span className="premium-hat-art" aria-hidden="true">
    <img src={premiumHat} alt="" width={768} height={1290} draggable={false} />
  </span>;
}

export function TryPremiumButton({ onClick }: { onClick: () => void }) {
  return <button className="try-premium" onClick={onClick}>
    <PremiumHat /><span>Try Premium</span>
  </button>;
}

function Availability({ included }: { included: boolean }) {
  return <span className={`tier-availability ${included ? 'included' : 'unavailable'}`}>
    {included ? <Icon name="check" size={20} /> : <span aria-hidden="true">−</span>}
    <span className="sr-only">{included ? 'Included' : 'Not included'}</span>
  </span>;
}

export function PremiumComparisonPage({ headingRef, onGetPremium }: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onGetPremium: () => void;
}) {
  return <section className="premium-comparison">
    <div className="comparison-intro">
      <h1 ref={headingRef} tabIndex={-1}>Free vs Premium</h1>
      <p>See what’s on the menu for each tier.</p>
    </div>

    <div className="tier-plans">
      <section className="tier-plan free-plan" aria-labelledby="free-plan-title">
        <div className="plan-heading"><h2 id="free-plan-title">Free</h2><span className="plan-badge">Your current tier</span></div>
        <p className="plan-price">£0</p>
        <p className="plan-description">A hand with the daily “what’s for dinner?”</p>
        <p className="free-plan-note">Discover, choose and get cooking.</p>
      </section>
      <section className="tier-plan premium-plan" aria-labelledby="premium-plan-title">
        <div className="plan-heading"><h2 id="premium-plan-title">Premium</h2><PremiumHat /></div>
        <div className="premium-prices">
          <p className="plan-price">£2.99<span>/month</span></p>
          <span className="price-or">or</span>
          <p className="plan-price">£19.99<span>/year</span></p>
        </div>
        <p className="plan-description">Everything in Free, plus six extra ways to make mealtimes yours.</p>
        <button className="button button-primary get-premium" onClick={onGetPremium} aria-describedby="premium-demo-note">Get Premium</button>
        <p id="premium-demo-note" className="premium-demo-note"><strong>Demo only. No payment.</strong> Explore the Premium demo, starting from Home.</p>
      </section>
    </div>

    <div className="comparison-table-wrap">
      <table className="comparison-table">
        <caption className="sr-only">Free and Premium features</caption>
        <colgroup><col className="feature-column" /><col /><col /></colgroup>
        <thead><tr><th scope="col">What’s included</th><th scope="col">Free</th><th scope="col">Premium</th></tr></thead>
        {[{ title: 'Your everyday essentials', features: sharedFeatures, shared: true },
          { title: 'A little extra, with Premium', features: premiumFeatures, shared: false }].map(group => <tbody key={group.title}>
          <tr className="feature-group"><th colSpan={3} scope="rowgroup">{group.title}</th></tr>
          {group.features.map(feature => <tr key={feature.name}>
            <th scope="row"><span className="feature-name">{feature.name}</span><span className="feature-detail">{feature.detail}</span></th>
            <td><Availability included={group.shared} /></td>
            <td><Availability included /></td>
          </tr>)}
        </tbody>)}
      </table>
    </div>
    <p className="comparison-demo-detail">You’re exploring a demo: recipes, nutrition, recommendations, meal plans, costs and the variety score are illustrative. Cooking stats count dish selections, not confirmed cooking.</p>
  </section>;
}
