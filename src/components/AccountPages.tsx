import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { recipeById } from '../data';
import type { DemoTier, SelectionRecord } from '../flow';
import { getEligibleSwaps } from '../premium';
import { getDemoVarietyScore, getTopMeals } from '../cookingStats';
import { Icon, Photo } from './Artwork';
import tomatoPasta from '../assets/loved-food/tomato-pasta.jpg';
import mushroomUdon from '../assets/loved-food/mushroom-udon.jpg';
import mushroomRice from '../assets/loved-food/mushroom-rice.jpg';
import crunchyCucumber from '../assets/loved-food/crunchy-cucumber.jpg';
import './account-pages.css';

type PageHeadingProps = {
  headingRef: RefObject<HTMLHeadingElement | null>;
};

const galleryPhotos: Record<string, string> = {
  'tomato-pasta': tomatoPasta,
  'mushroom-udon': mushroomUdon,
  'mushroom-rice': mushroomRice,
  'crunchy-cucumber': crunchyCucumber,
};

const accountNames = { free: 'Demo cook', premium: 'Premium demo cook' };

export function SettingsPage({ headingRef, tier, onSwitchAccount, onOpenProfile, onOpenGallery, onReplayGuide }: PageHeadingProps & {
  tier: DemoTier;
  onSwitchAccount: (tier: DemoTier) => void;
  onOpenProfile: () => void;
  onOpenGallery: () => void;
  onReplayGuide: () => void;
}) {
  const [guideReplayed, setGuideReplayed] = useState(false);
  return <section className="account-page settings-page">
    <h1 ref={headingRef} tabIndex={-1}>Settings</h1>
    <section className="account-details" aria-labelledby="account-heading">
      <h2 id="account-heading">Account</h2>
      <fieldset className="account-switch">
        <legend>Switch demo account</legend>
        <div className="account-options">
          {(['free', 'premium'] as const).map(option => <label key={option}>
            <input type="radio" name="demo-account" value={option} checked={tier === option}
              onChange={() => onSwitchAccount(option)} />
            <span>{option === 'free' ? 'Free' : 'Premium'}</span>
            {tier === option && <Icon name="check" size={17} />}
          </label>)}
        </div>
      </fieldset>
      <button className="account-profile-link" aria-label="View profile" onClick={onOpenProfile}>
        <span><strong>{accountNames[tier]}</strong><small>Local demo profile</small></span>
        <Icon name="arrow-right" />
      </button>
    </section>
    <button className="settings-gallery-link" onClick={onOpenGallery}>
      <span>Loved food</span><Icon name="arrow-right" size={24} />
    </button>
    <button className="settings-gallery-link" onClick={() => { onReplayGuide(); setGuideReplayed(true); }}>
      <span>Replay guide</span><Icon name="arrow-right" size={24} />
    </button>
    {guideReplayed && <p className="guide-replay-status" role="status">Guide restarted. Tips will appear as you explore.</p>}
  </section>;
}

export function ProfilePage({ headingRef, tier, onOpenStats }: PageHeadingProps & {
  tier: DemoTier;
  onOpenStats: () => void;
}) {
  return <section className="account-page settings-page">
    <h1 ref={headingRef} tabIndex={-1}>Your profile</h1>
    <section className="account-details" aria-labelledby="profile-heading">
      <h2 id="profile-heading">{accountNames[tier]}</h2>
      <dl>
        <div><dt>Account</dt><dd>{tier === 'premium' ? 'Premium' : 'Free'}</dd></div>
        <div><dt>Profile</dt><dd>Local demo profile</dd></div>
      </dl>
    </section>
    {tier === 'premium' && <button className="settings-gallery-link" onClick={onOpenStats}>
      <span>Your cooking stats</span><Icon name="arrow-right" size={24} />
    </button>}
  </section>;
}

export function CookingStatsPage({ headingRef, selections }: PageHeadingProps & { selections: SelectionRecord[] }) {
  const meals = getTopMeals(selections);
  return <section className="account-page settings-page">
    <h1 ref={headingRef} tabIndex={-1}>Your cooking stats</h1>
    <p className="intro-copy">Every time you choose “Let’s cook it”, that dish gets a pick.</p>
    <section className="account-details variety-score" aria-labelledby="variety-heading">
      <div><h2 id="variety-heading">Variety score</h2><p>Fixed demo score for dishes and cuisines.</p></div>
      <strong>{getDemoVarietyScore()}<span> / 100</span></strong>
    </section>
    <section className="account-details top-meals" aria-labelledby="top-meals-heading">
      <h2 id="top-meals-heading">Top meals</h2>
      {meals.length ? <ol>{meals.map(({ recipe, picks }) => <li key={recipe.id}>
        <span className="top-meal-photo" aria-hidden="true"><Photo kind={recipe.photo} /></span>
        <strong>{recipe.name}</strong><span className="top-meal-count">{picks} {picks === 1 ? 'pick' : 'picks'}</span>
      </li>)}</ol> : <p>Choose a dish to see your first pick here.</p>}
    </section>
  </section>;
}

function DishContent({ recipeId }: { recipeId: string }) {
  const recipe = recipeById(recipeId);
  const photo = galleryPhotos[recipeId];

  return <>
    <div className="loved-food-photo">
      {photo ? <img src={photo} alt="" width="440" height="440" loading="lazy" decoding="async" /> : <Photo kind={recipe.photo} />}
    </div>
    <h3>{recipe.name}</h3>
  </>;
}

type SavedDishProps = {
  selection: SelectionRecord;
  selected: boolean;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => boolean;
  onOpenSwaps?: (recipeId: string) => void;
  headingRef: PageHeadingProps['headingRef'];
};

function SavedDishCard({ selection, selected, onSelect, onDelete, headingRef, onOpenSwaps }: SavedDishProps) {
  const name = recipeById(selection.recipeId).name;
  const row = useRef<HTMLLIElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const press = useRef<{ pointerId: number; x: number; y: number; timer: number } | null>(null);
  const keyboardEdit = useRef(false);
  const [holding, setHolding] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  function cancelHold() {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
    setHolding(false);
  }

  useEffect(() => {
    if (!holding) return;
    window.addEventListener('scroll', cancelHold, true);
    window.addEventListener('blur', cancelHold);
    return () => {
      window.removeEventListener('scroll', cancelHold, true);
      window.removeEventListener('blur', cancelHold);
      if (press.current) window.clearTimeout(press.current.timer);
    };
  }, [holding]);

  useEffect(() => {
    if (!selected) return;
    if (keyboardEdit.current) {
      removeButton.current?.focus({ preventScroll: true });
      keyboardEdit.current = false;
    }
    function dismissOutside(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && !row.current?.contains(event.target)) onSelect(null);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (row.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
      onSelect(null);
    }
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [selected, onSelect]);

  function startHold(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || selected || press.current) return;
    setDeleteFailed(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    setHolding(true);
    press.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      timer: window.setTimeout(() => {
        cancelHold();
        onSelect(selection.id);
      }, 450),
    };
  }

  function deleteChoice() {
    if (!onDelete(selection.id)) {
      setDeleteFailed(true);
      return;
    }
    const neighbor = row.current?.nextElementSibling ?? row.current?.previousElementSibling;
    const nextFocus = neighbor?.querySelector('button') ?? headingRef.current;
    nextFocus?.focus({ preventScroll: true });
    onSelect(null);
  }

  return <li ref={row} className={`loved-food-card saved-dish${holding ? ' is-pressing' : ''}${selected ? ' is-selected' : ''}`}
    onBlur={event => {
      if (selected && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onSelect(null);
    }}>
    <div className="saved-dish-face">
      <DishContent recipeId={selection.recipeId} />
      <button ref={trigger} type="button" className="saved-dish-trigger" aria-label={`Edit ${name}`} aria-expanded={selected}
        onPointerDown={startHold}
        onPointerMove={event => {
          const start = press.current;
          if (start?.pointerId === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cancelHold();
        }}
        onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold}
        onContextMenu={event => event.preventDefault()}
        onClick={event => {
          // Native keyboard and assistive activations produce clicks with no pointer click count.
          if (event.detail !== 0) return;
          if (selected) {
            removeButton.current?.focus({ preventScroll: true });
            return;
          }
          setDeleteFailed(false);
          keyboardEdit.current = true;
          onSelect(selection.id);
        }} />
    </div>
    {onOpenSwaps && <button className="saved-dish-swap text-link" data-guide="spice" onClick={() => onOpenSwaps(selection.recipeId)}>
      <Icon name="shuffle" size={16} />Spice it up
    </button>}
    {selected && <button ref={removeButton} type="button" className="saved-dish-delete" aria-label={`Delete ${name}`}
      onKeyDown={event => { if (event.repeat && event.key === 'Enter') event.preventDefault(); }}
      onClick={deleteChoice}>
      <span aria-hidden="true">−</span>
    </button>}
    {selected && deleteFailed && <p className="saved-dish-error" role="alert">Couldn’t remove this choice. Try again.</p>}
  </li>;
}

export function LovedFoodPage({ headingRef, selections, onDelete, onOpenSwaps }: PageHeadingProps & {
  selections: SelectionRecord[];
  onDelete: (id: string) => boolean;
  onOpenSwaps?: (recipeId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return <section className="account-page loved-food-page">
    <h1 ref={headingRef} tabIndex={-1}>Loved food</h1>
    {selections.length > 0 ? <section>
      <h2 className="gallery-section-title">Your choices</h2>
      <p className="gallery-edit-hint">Press and hold a dish to remove it.</p>
      <ul className="loved-food-grid" aria-label="Loved dishes">
        {[...selections].reverse().map(selection =>
          <SavedDishCard key={selection.id} selection={selection} selected={selectedId === selection.id}
            onSelect={setSelectedId} onDelete={onDelete} headingRef={headingRef}
            onOpenSwaps={onOpenSwaps && getEligibleSwaps(selection.recipeId, selections).length ? onOpenSwaps : undefined} />
        )}
      </ul>
    </section> : <p className="empty-state">Choose a dish to cook and it will appear here.</p>}
  </section>;
}
