import type { RefObject } from 'react';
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

function DishCard({ recipeId }: { recipeId: string }) {
  const recipe = recipeById(recipeId);
  const photo = examplePhotos[recipeId];

  return <li className="loved-food-card">
    <div className="loved-food-photo">
      {photo ? <img src={photo} alt="" width="440" height="440" loading="lazy" decoding="async" /> : <Photo kind={recipe.photo} />}
    </div>
    <h3>{recipe.name}</h3>
  </li>;
}

export function LovedFoodPage({ headingRef, selections }: PageHeadingProps & { selections: SelectionRecord[] }) {
  return <section className="account-page loved-food-page">
    <h1 ref={headingRef} tabIndex={-1}>Loved food</h1>
    {selections.length > 0 && <section>
      <h2 className="gallery-section-title">Your choices</h2>
      <ul className="loved-food-grid" aria-label="Loved dishes">
        {[...selections].reverse().map((selection, index) =>
          <DishCard key={`${selection.recipeId}-${selection.selectedAt}-${index}`} recipeId={selection.recipeId} />
        )}
      </ul>
    </section>}
    <section>
      <h2 className="gallery-section-title" id="example-dishes">Example dishes</h2>
      <ul className="loved-food-grid" aria-labelledby="example-dishes">
        {Object.keys(examplePhotos).map(id => <DishCard key={id} recipeId={id} />)}
      </ul>
    </section>
  </section>;
}
