import { useEffect, useState, type RefObject } from 'react';
import type { SelectionRecord } from '../flow';
import { createWeeklyPlanPng, getDemoWeeklyPlan } from '../weeklyPlan';
import { Mascot } from './Artwork';
import './weekly-plan.css';

export function WeeklyPlanPage({ headingRef, selections }: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  selections: readonly SelectionRecord[];
}) {
  const [plan] = useState(() => getDemoWeeklyPlan(selections));
  const [imageUrl, setImageUrl] = useState('');
  const [exportFailed, setExportFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Preparing a real download link keeps saving within the tap gesture on mobile.
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    createWeeklyPlanPng(plan).then(blob => {
      if (active) {
        url = URL.createObjectURL(blob);
        setImageUrl(url);
      }
    }).catch(() => {
      if (active) setExportFailed(true);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [plan, attempt]);

  return <section className="weekly-plan" aria-labelledby="week-heading">
    <div className="weekly-plan-header">
      <div>
        <h1 id="week-heading" ref={headingRef} tabIndex={-1}>Plan the week</h1>
        <p className="intro-copy">Your sample menu, Monday to Sunday. Prices are estimates for each whole recipe.</p>
        {imageUrl ? <a className="button button-primary weekly-plan-download" href={imageUrl} download="whatthecook-weekly-plan.png">
          Save week as PNG
        </a> : exportFailed ? <>
          <p className="weekly-plan-error" role="alert">Couldn’t prepare the image.</p>
          <button type="button" className="button button-secondary weekly-plan-download" onClick={() => {
            setExportFailed(false);
            setAttempt(value => value + 1);
          }}>Try PNG export again</button>
        </> : <button className="button button-primary weekly-plan-download" disabled>Preparing PNG…</button>}
      </div>
      <Mascot className="weekly-plan-mascot" pose="reading" />
    </div>
    <div className="weekly-plan-days">
      {plan.map(({ day, meals }) => <section className="weekly-plan-day" key={day} aria-label={day}>
        <h2>{day}</h2>
        <dl>
          {meals.map(meal => <div className="weekly-plan-meal" key={meal.slot}>
            <dt>{meal.slot}</dt>
            <dd>
              <div className="weekly-plan-dish">
                <strong>{meal.name}</strong>
                <span className="weekly-plan-price">{meal.cost}</span>
              </div>
              <p>{meal.minutes} min · Serves {meal.servings}</p>
            </dd>
          </div>)}
        </dl>
      </section>)}
    </div>
  </section>;
}
