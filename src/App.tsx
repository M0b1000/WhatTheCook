import { useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { recipes, recipeById, sensoryCues, tasteCues, type Cue, type Recipe } from './data';
import { activeRecipeId, dishBatch, flowReducer, initialState, type RecoveryRoute } from './flow';
import { HeroArt, Icon, Mascot, Photo, type IconName } from './components/Artwork';

const stageNames = ['First picks', 'Senses', 'Tastes', 'Refined picks'];
const recoveryOptions: { route: RecoveryRoute | 'manual'; title: string; description: string; icon: IconName }[] = [
  { route: 'different', title: 'Something different', description: 'A fresh direction.', icon: 'shuffle' },
  { route: 'easier', title: 'Something easier', description: 'Less effort. Still delicious.', icon: 'chef' },
  { route: 'choose', title: 'Help me choose', description: 'One best pick for you.', icon: 'target' },
  { route: 'familiar', title: 'Something familiar', description: 'Back to comforting favourites.', icon: 'bowl' },
  { route: 'manual', title: "I'll do it myself", description: 'Open the recipe hub.', icon: 'book' },
];

function Button({ children, onClick, secondary = false, icon, className = '' }: {
  children: ReactNode; onClick: () => void; secondary?: boolean; icon?: IconName; className?: string;
}) {
  return <button className={`button ${secondary ? 'button-secondary' : 'button-primary'} ${className}`} onClick={onClick}>
    {icon && <Icon name={icon} size={21} />}<span>{children}</span>
  </button>;
}

function RecipeFacts({ recipe }: { recipe: Recipe }) {
  return <div className="recipe-facts"><span><Icon name="clock" size={17} />{recipe.minutes} min</span><span><Icon name="people" size={18} />{recipe.servings} servings</span></div>;
}

function SwipeCard({ children, onNext, onPrevious, canPrevious, remainingCards, single = false, cardKey }: {
  children: ReactNode; onNext: () => void; onPrevious: () => void; canPrevious: boolean; remainingCards: number; single?: boolean; cardKey: string;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const backCount = Math.min(5, Math.max(1, remainingCards)) - 1;
  return <div className="card-stack" style={{ '--stack-depth': backCount } as CSSProperties}>
    {Array.from({ length: backCount }, (_, index) => {
      const depth = backCount - index;
      return <div className="card-back" aria-hidden="true" key={depth} style={{ '--depth': depth } as CSSProperties} />;
    })}
    <article className={`playing-card ${drag ? 'is-dragging' : ''}`} tabIndex={single ? undefined : 0}
      aria-label={single ? undefined : 'Browse cards. Use left and right arrow keys, or swipe.'}
      style={drag ? { transform: `translateX(${drag * .45}px) rotate(${drag * .025}deg)` } : undefined}
      onKeyDown={(event) => {
        if (single || event.target !== event.currentTarget) return;
        if (event.key === 'ArrowRight') { event.preventDefault(); onNext(); }
        if (event.key === 'ArrowLeft' && canPrevious) { event.preventDefault(); onPrevious(); }
      }}
      onPointerDown={(event) => {
        if (single || (event.target as Element).closest('button,input,a,label,fieldset') || (event.pointerType === 'mouse' && event.button !== 0)) return;
        start.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        const x = event.clientX - start.current.x;
        const y = event.clientY - start.current.y;
        if (Math.abs(y) > Math.abs(x) && Math.abs(y) > 15) { start.current = null; setDrag(0); return; }
        if (Math.abs(x) > 8) setDrag(Math.max(-160, Math.min(160, x)));
      }}
      onPointerUp={(event) => {
        if (start.current) {
          const x = event.clientX - start.current.x;
          const y = event.clientY - start.current.y;
          if (Math.abs(x) > 65 && Math.abs(x) > Math.abs(y) * 1.4) {
            if (x < 0) onNext(); else if (canPrevious) onPrevious();
          }
        }
        start.current = null; setDrag(0);
      }}
      onPointerCancel={() => { start.current = null; setDrag(0); }}>
      <div className="card-content" key={cardKey}>{children}</div>
    </article>
  </div>;
}

function BrowseHint({ canPrevious, previous, next, cue = false }: {
  canPrevious: boolean; previous: () => void; next: () => void; cue?: boolean;
}) {
  return <div className="browse-hint">
    <button className="icon-button" aria-label="Previous card" onClick={previous} disabled={!canPrevious}><Icon name="arrow-left" size={20} /></button>
    <span>Swipe to {cue ? 'explore' : 'browse'}</span>
    <button className="icon-button" aria-label="Next card" onClick={next}><Icon name="arrow-right" size={20} /></button>
  </div>;
}

function Rating({ cue, value, onRate }: { cue: Cue; value?: number; onRate: (value: number) => void }) {
  return <fieldset className="rating-field"><legend>How much do you fancy this?</legend>
    <div className="rating-options">{[1, 2, 3, 4, 5].map((score) => <label key={score} className={`rating-option ${value === score ? 'selected' : ''}`}>
      <input type="radio" name={`rating-${cue.id}`} value={score} checked={value === score} onChange={() => onRate(score)} aria-label={`${score} out of 5 for ${cue.name}`} />
      <span>{score}</span>
    </label>)}</div>
    <div className="rating-endpoints"><span>Not for me</span><span>Yes, please</span></div>
  </fieldset>;
}

export default function App() {
  const [state, dispatch] = useReducer(flowReducer, initialState);
  const heading = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);
  const recipeId = activeRecipeId(state);
  const recipe = recipeId ? recipeById(recipeId) : null;
  const stage = ['initial', 'senses', 'tastes', 'refined'].indexOf(state.screen) + 1;
  const cueStage = state.screen === 'senses' || state.screen === 'tastes';
  const cues = state.screen === 'tastes' ? tasteCues.filter(cue => cue.category === state.tasteCategory) : sensoryCues;
  const cueIndex = state.screen === 'tastes' ? state.indexes.tastes : state.indexes.senses;
  const cue = cues[cueIndex];
  const currentIndex = state.screen === 'assisted' ? state.indexes.assisted : state.screen === 'refined' ? state.indexes.refined : state.indexes.initial;
  const singleChoice = state.screen === 'assisted' && state.recoveryRoute === 'choose';
  const next = () => dispatch(cueStage ? { type: 'NEXT_CUE', count: cues.length } : { type: 'NEXT' });
  const previous = () => dispatch({ type: 'PREVIOUS' });
  const commit = () => dispatch({ type: 'COMMIT', selectedAt: new Date().toISOString() });
  const allCues = [...sensoryCues, ...tasteCues];
  const ratedCues = allCues.filter(item => state.ratings[item.id] !== undefined);
  const isRecipe = state.screen === 'recipe';
  const showBack = state.history.length > 0;

  useEffect(() => {
    document.title = `${state.screen === 'home' ? 'Good food. Zero judgment.' : state.screen === 'hub' ? 'JustCookIt!' : recipe?.name ?? 'Find your next good meal'} | WhatTheCook`;
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [state.screen, isRecipe ? recipeId : null]);

  const title = (text: ReactNode, className = '') => <h1 ref={heading} tabIndex={-1} className={className}>{text}</h1>;
  const intro = (label: string, text: ReactNode, description: string) => <div className="focus-intro">
    <div className="eyebrow"><span className="little-spark" aria-hidden="true">✳</span>{label}</div>
    {title(text)}<p className="intro-copy">{description}</p>
    {stage > 0 && <div className="stage-progress" aria-label={`Stage ${stage} of 4: ${stageNames[stage - 1]}`}>
      {stageNames.map((name, index) => <span key={name} className={index + 1 <= stage ? 'complete' : ''} title={name} />)}
    </div>}
  </div>;

  return <div className={`app screen-${state.screen}`}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="brand-wrap">
        {showBack && <button className="icon-button header-back" aria-label="Back" onClick={() => dispatch({ type: 'BACK' })}><Icon name="arrow-left" /></button>}
        {isRecipe ? <div className="brand"><Mascot /><span>WhatTheCook</span></div> : <button className="brand" aria-label="WhatTheCook home" onClick={() => dispatch({ type: 'GO_HOME' })}><Mascot /><span>WhatTheCook</span></button>}
      </div>
      {!isRecipe && <nav className="header-nav" aria-label="Main navigation">
        {!['assisted', 'exhausted'].includes(state.screen) && <button className={stage > 0 ? 'active' : ''} onClick={() => dispatch({ type: 'START_DISCOVERY' })}>Find my food</button>}
        <button className={['hub', 'preview'].includes(state.screen) ? 'active' : ''} onClick={() => dispatch({ type: 'OPEN_HUB' })}>Recipe hub<Icon name="arrow-right" size={16} /></button>
      </nav>}
      {isRecipe && <span className="header-note"><Icon name="check" size={17} />A good choice.</span>}
    </header>

    <main id="main" className="main-content">
      {state.screen === 'home' && <section className="home-layout">
        <div className="home-intro"><div className="eyebrow"><span className="little-spark" aria-hidden="true">✳</span>LESS DECIDING. MORE DELICIOUS.</div>
          {title(<>Hungry.<br />Not inspired<span className="yellow-text">?</span></>)}
          <p className="intro-copy">A little help choosing,<br className="desktop-break" /> or straight to the recipes?</p>
        </div>
        <div className="home-art"><HeroArt /></div>
        <div className="home-routes">
          <button className="route-card route-discovery" onClick={() => dispatch({ type: 'START_DISCOVERY' })}>
            <span className="route-illustration"><Icon name="shuffle" size={38} /></span><span className="route-copy"><strong>WhatTheCook?</strong><span>Help me find what I feel like.</span></span><Icon name="arrow-right" size={28} />
          </button>
          <button className="route-card route-manual" onClick={() => dispatch({ type: 'OPEN_HUB' })}>
            <span className="route-illustration"><Icon name="book" size={38} /></span><span className="route-copy"><strong>JustCookIt!</strong><span>I'll pick from the recipe hub.</span></span><Icon name="arrow-right" size={28} />
          </button>
        </div>
        <p className="home-signoff">Good food. Zero judgment.<span aria-hidden="true">✦</span></p>
      </section>}

      {(['initial', 'refined', 'assisted'].includes(state.screen)) && recipe && <section className="focus-layout">
        {state.screen === 'initial' ? intro('STAGE 1 OF 4 · FIRST PICKS', <>Your next<br />strong contender.</>, 'A few ideas to get you started.')
          : state.screen === 'refined' ? intro('STAGE 4 OF 4 · REFINED PICKS', <>More your<br />kind of thing.</>, "A little closer to what you're craving.")
          : singleChoice ? intro('HELP ME CHOOSE', <>One good<br />call.</>, "Here's our pick for you.")
          : intro(recoveryOptions.find(option => option.route === state.recoveryRoute)!.title.toUpperCase(), state.recoveryRoute === 'easier' ? <>Less fuss.<br />Still delicious.</> : state.recoveryRoute === 'familiar' ? <>A little<br />familiar comfort.</> : <>A fresh<br />direction.</>, 'One more little helping of ideas.')}
        <div className="focus-body">
          <SwipeCard cardKey={recipe.id} remainingCards={dishBatch(state).length - currentIndex} single={singleChoice} onNext={next} onPrevious={previous} canPrevious={currentIndex > 0}>
            <div className="card-photo"><Photo kind={recipe.photo} /><span className="sticker">{recipe.minutes} MIN</span><Mascot className="card-mascot" /></div>
            <div className="card-copy"><h2>{recipe.name}</h2><div className="tag-row"><span className="tag"><Icon name="chef" size={16} />{state.screen === 'initial' || singleChoice ? 'Simple prep' : recipe.cuisine}</span><span className="tag"><Icon name="people" size={16} />{recipe.servings} servings</span></div><p>{recipe.tagline}</p>
              {state.screen === 'refined' && <p className="refined-note"><Icon name="spark" size={16} />A fresh set to explore.</p>}
            </div>
          </SwipeCard>
          {!singleChoice && <BrowseHint canPrevious={currentIndex > 0} previous={previous} next={next} />}
          <div className={`action-row ${state.screen !== 'assisted' ? 'action-row-primary' : ''} ${singleChoice ? 'single-actions' : ''}`}>
            {state.screen === 'assisted' && <Button secondary icon="close" onClick={() => dispatch({ type: 'REJECT' })}>Not this one</Button>}
            <Button icon="check" onClick={commit}>Let's cook it</Button>
          </div>
          {state.screen === 'refined' && <button className="text-link recovery-link" onClick={() => dispatch({ type: 'OPEN_RECOVERY' })}>What would help?</button>}
          <p className="sr-only" aria-live="polite">{recipe.name}</p>
        </div>
      </section>}

      {cueStage && <section className="focus-layout preference-layout">
        {state.screen === 'senses' ? intro('STAGE 2 OF 4 · SENSES', <>What feels<br />like a yes?</>, 'Rate each cue. You can like more than one.')
          : intro('STAGE 3 OF 4 · TASTES', <>Your kind<br />of flavour.</>, 'Rate a few favourites. Mix and match.')}
        <div className="focus-body">
          {state.screen === 'tastes' && <div className="taste-tabs" aria-label="Preference categories">{['Cuisine', 'Protein', 'Ingredients'].map(category => <button key={category} aria-pressed={category === state.tasteCategory} onClick={() => dispatch({ type: 'SET_TASTE_CATEGORY', value: category })}>{category}</button>)}</div>}
          <SwipeCard cardKey={cue.id} remainingCards={cues.length - cueIndex} onNext={next} onPrevious={previous} canPrevious={cueIndex > 0}>
            <div className="card-photo cue-photo"><Photo kind={cue.photo} /><span className={`sticker ${state.screen === 'senses' ? 'sticker-coral' : 'sticker-lime'}`}>{cue.category.toUpperCase()}</span><Mascot className="card-mascot" /></div>
            <div className="card-copy cue-copy"><h2>{cue.name}</h2><p>{cue.description}</p><Rating cue={cue} value={state.ratings[cue.id]} onRate={value => dispatch({ type: 'RATE', cueId: cue.id, value })} /></div>
          </SwipeCard>
          {ratedCues.length > 0 && <div className="rating-history" aria-label="Your ratings">{ratedCues.map(item => <span className="tag" key={item.id}>{item.name}<b>{state.ratings[item.id]}</b></span>)}</div>}
          <BrowseHint cue canPrevious={cueIndex > 0} previous={previous} next={next} />
          <div className="action-row action-row-primary"><Button icon="check" onClick={() => dispatch({ type: 'CONTINUE' })}>{state.screen === 'senses' ? 'Continue' : 'Show my dishes'}</Button></div>
          <p className="optional-hint">Rate as many or as few as you like.</p><p className="sr-only" aria-live="polite">{cue.category}: {cue.name}</p>
        </div>
      </section>}

      {state.screen === 'recovery' && <section className="focus-layout recovery-layout">
        <div>{intro("LET'S FIND YOUR WAY IN", <>What would<br />help?</>, 'No wrong answers. We can try another angle.')}<Mascot pose="thinking" className="recovery-mascot" /></div>
        <div className="recovery-options">{recoveryOptions.map(option => <button key={option.route} className={`recovery-option ${option.route === 'choose' ? 'featured' : ''}`} onClick={() => option.route === 'manual' ? dispatch({ type: 'OPEN_HUB' }) : dispatch({ type: 'CHOOSE_RECOVERY', route: option.route })}>
          <span className="recovery-icon"><Icon name={option.icon} size={32} /></span><span><strong>{option.title}</strong><small>{option.description}</small></span><Icon name="arrow-right" size={23} />
        </button>)}</div>
      </section>}

      {state.screen === 'exhausted' && <section className="exhausted-layout">
        <div className="eyebrow">NO PRESSURE</div>{title(<>Sorry, we<br />missed the spot.</>)}<Mascot pose="reading" className="apology-mascot" /><p className="intro-copy">You can pick something yourself<br />in the recipe hub.</p><Button icon="arrow-right" onClick={() => dispatch({ type: 'OPEN_HUB' })}>I'll do it myself</Button>
      </section>}

      {state.screen === 'hub' && <section className="hub-layout">
        <div className="hub-heading"><div><div className="eyebrow">THE RECIPE HUB</div>{title('JustCookIt!')}<p className="intro-copy">Your call. Browse something good.</p></div><Mascot /></div>
        <div className="hub-tools"><label className="search-box"><Icon name="search" size={23} /><span className="sr-only">Search for a dish</span><input type="search" placeholder="Search for a dish" value={state.search} onChange={event => dispatch({ type: 'SET_SEARCH', value: event.target.value })} /></label>
          <div className="category-filters" aria-label="Recipe categories">{['All', 'Pasta', 'Rice', 'Soups', 'Sides'].map(category => <button key={category} aria-pressed={state.category === category} onClick={() => dispatch({ type: 'SET_CATEGORY', value: category })}>{category}</button>)}</div>
        </div>
        <h2 className="section-title">{state.search.trim() ? 'Search results' : state.category === 'All' ? 'All recipes' : state.category}</h2>
        <div className="recipe-grid">{recipes.filter(item => (state.category === 'All' || item.category === state.category) && item.name.toLowerCase().includes(state.search.trim().toLowerCase())).map(item => <button className="hub-card" key={item.id} onClick={() => dispatch({ type: 'OPEN_PREVIEW', recipeId: item.id })} aria-label={`Preview ${item.name}`}>
          <div className="hub-card-photo"><Photo kind={item.photo} /></div><div className="hub-card-copy"><h3>{item.name}</h3><span className="hub-time"><Icon name="clock" size={16} />{item.minutes} min</span><span className="preview-action">Preview<Icon name="arrow-right" size={21} /></span></div>
        </button>)}</div>
        {!recipes.some(item => (state.category === 'All' || item.category === state.category) && item.name.toLowerCase().includes(state.search.trim().toLowerCase())) && <div className="empty-state"><Icon name="search" size={38} /><h2>Nothing in this corner.</h2><p>Try another dish name or browse all recipes.</p><Button onClick={() => { dispatch({ type: 'SET_SEARCH', value: '' }); dispatch({ type: 'SET_CATEGORY', value: 'All' }); }}>Show all recipes</Button></div>}
      </section>}

      {state.screen === 'preview' && recipe && <section className="preview-layout">
        <div className="preview-intro"><button className="text-link back-link" onClick={() => dispatch({ type: 'BACK' })}><Icon name="arrow-left" size={18} />Back to recipe hub</button><div className="eyebrow">RECIPE PREVIEW</div>{title(recipe.name)}<RecipeFacts recipe={recipe} /><p className="intro-copy">{recipe.description}</p></div>
        <div className="preview-visual"><Photo kind={recipe.photo} /><span className="sticker">{recipe.minutes} MIN</span><Mascot className="card-mascot" /></div>
        <div className="preview-details"><section><h2><Icon name="chef" />What you'll need</h2><div className="ingredient-preview">{recipe.ingredients.map(ingredient => <span className="tag" key={ingredient}>{ingredient}</span>)}</div></section><section><h2><Icon name="spark" />The idea</h2><p>{recipe.method[0]} {recipe.method.at(-1)}</p></section><div className="action-row"><Button secondary onClick={() => dispatch({ type: 'BACK' })}>Back to recipe hub</Button><Button icon="check" onClick={commit}>Let's cook it</Button></div></div>
      </section>}

      {isRecipe && recipe && <section className="full-recipe" key={recipe.id}>
        {state.recipePath.length > 1 && <button className="text-link back-link" onClick={() => dispatch({ type: 'BACK_TO_MAIN' })}><Icon name="arrow-left" size={18} />Back to {recipeById(state.recipePath[0]).name}</button>}
        <div className="recipe-heading"><span className="choice-badge"><Icon name="check" size={17} />GOOD CHOICE</span>{title(recipe.name)}<RecipeFacts recipe={recipe} /></div>
        <div className="recipe-banner"><Photo kind={recipe.photo} /><Mascot className="card-mascot" /></div>
        <div className="recipe-sections"><section className="recipe-panel ingredients-panel"><h2>Ingredients</h2><ul>{recipe.ingredients.map(ingredient => <li key={ingredient}><span className="ingredient-dot" />{ingredient}</li>)}</ul></section>
          <section className="recipe-panel method-panel"><h2>Method</h2><ol>{recipe.method.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol></section>
          <section className="recipe-panel nutrition-panel"><div><h2>Nutrition</h2><p className="muted">Illustrative values · per serving</p></div><dl className="nutrition-grid"><div><dt>Energy</dt><dd>{recipe.nutrition.kcal}<small>kcal</small></dd></div><div><dt>Protein</dt><dd>{recipe.nutrition.protein}<small>g</small></dd></div><div><dt>Carbs</dt><dd>{recipe.nutrition.carbs}<small>g</small></dd></div><div><dt>Fat</dt><dd>{recipe.nutrition.fat}<small>g</small></dd></div></dl></section>
          {recipe.sideId && <section className="recipe-panel pairing-panel"><div className="section-heading"><h2>Fancy a side?</h2><span className="optional-tag">Optional</span></div><div className="side-recommendation"><div className="side-photo"><Photo kind={recipeById(recipe.sideId).photo} /></div><div><h3>{recipeById(recipe.sideId).name}</h3><span className="hub-time"><Icon name="clock" size={16} />{recipeById(recipe.sideId).minutes} min</span><Button onClick={() => dispatch({ type: 'CHOOSE_SIDE', recipeId: recipe.sideId!, selectedAt: new Date().toISOString() })}>Choose this side</Button></div></div></section>}
        </div>
        <div className="recipe-finish"><Button onClick={() => dispatch({ type: 'DONE' })}>Done</Button><p>Finished choosing? Head back Home.</p></div>
      </section>}
    </main>
    <footer className="site-footer"><span>WhatTheCook</span><p>Frontend demo · Sample recipes &amp; images</p><span className="footer-spark" aria-hidden="true">✳</span></footer>
  </div>;
}
