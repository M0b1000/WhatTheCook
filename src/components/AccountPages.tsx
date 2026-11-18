import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { recipeById } from '../data';
import type { SelectionRecord } from '../flow';
import { Icon, Photo } from './Artwork';
import tomatoPasta from '../assets/loved-food/tomato-pasta.jpg';
import mushroomUdon from '../assets/loved-food/mushroom-udon.jpg';
import mushroomRice from '../assets/loved-food/mushroom-rice.jpg';
import crunchyCucumber from '../assets/loved-food/crunchy-cucumber.jpg';
import './account-pages.css';

type PageHeadingProps = {
  headingRef: RefObject<HTMLHeadingElement | null>;
};

const examplePhotos: Record<string, string> = {
  'tomato-pasta': tomatoPasta,
  'mushroom-udon': mushroomUdon,
  'mushroom-rice': mushroomRice,
  'crunchy-cucumber': crunchyCucumber,
};

export function SettingsPage({ headingRef, onOpenGallery }: PageHeadingProps & { onOpenGallery: () => void }) {
  return <section className="account-page settings-page">
    <h1 ref={headingRef} tabIndex={-1}>Settings</h1>
    <section className="account-details" aria-labelledby="account-heading">
      <h2 id="account-heading">Account</h2>
      <dl>
        <div><dt>Display name</dt><dd>Demo cook</dd></div>
        <div><dt>Profile</dt><dd>Local demo profile</dd></div>
      </dl>
    </section>
    <button className="settings-gallery-link" onClick={onOpenGallery}>
      <span>Loved food</span><Icon name="arrow-right" size={24} />
    </button>
  </section>;
}

function DishContent({ recipeId }: { recipeId: string }) {
  const recipe = recipeById(recipeId);
  const photo = examplePhotos[recipeId];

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
  headingRef: PageHeadingProps['headingRef'];
};

function SavedDishCard({ selection, selected, onSelect, onDelete, headingRef }: SavedDishProps) {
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
    {selected && <button ref={removeButton} type="button" className="saved-dish-delete" aria-label={`Delete ${name}`}
      onKeyDown={event => { if (event.repeat && event.key === 'Enter') event.preventDefault(); }}
      onClick={deleteChoice}>
      <span aria-hidden="true">−</span>
    </button>}
    {selected && deleteFailed && <p className="saved-dish-error" role="alert">Couldn’t remove this choice. Try again.</p>}
  </li>;
}

export function LovedFoodPage({ headingRef, selections, onDelete }: PageHeadingProps & {
  selections: SelectionRecord[];
  onDelete: (id: string) => boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return <section className="account-page loved-food-page">
    <h1 ref={headingRef} tabIndex={-1}>Loved food</h1>
    {selections.length > 0 && <section>
      <h2 className="gallery-section-title">Your choices</h2>
      <p className="gallery-edit-hint">Press and hold a dish to remove it.</p>
      <ul className="loved-food-grid" aria-label="Loved dishes">
        {[...selections].reverse().map(selection =>
          <SavedDishCard key={selection.id} selection={selection} selected={selectedId === selection.id}
            onSelect={setSelectedId} onDelete={onDelete} headingRef={headingRef} />
        )}
      </ul>
    </section>}
    <section>
      <h2 className="gallery-section-title" id="example-dishes">Example dishes</h2>
      <ul className="loved-food-grid" aria-labelledby="example-dishes">
        {Object.keys(examplePhotos).map(id => <li key={id} className="loved-food-card"><DishContent recipeId={id} /></li>)}
      </ul>
    </section>
  </section>;
}
