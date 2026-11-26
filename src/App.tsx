import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { recipes, recipeById, sensoryCues, tasteCues, type Cue, type Recipe } from './data';
import { activeRecipeId, dishBatch, type FlowAction, type RecoveryRoute, type Screen } from './flow';
import { Icon, Mascot, Photo, type IconName } from './components/Artwork';
import { ChefDashboard } from './components/ChefDashboard';
import { SwipeCard } from './components/SwipeCard';
import { CookingStatsPage, LovedFoodPage, ProfilePage, SettingsPage } from './components/AccountPages';
import { newSelectionId } from './selectionHistory';
import { useDemoAccount } from './useDemoAccount';
import { getDemoRecipeCost, getDemoSwaps, getEligibleSwaps } from './premium';
import { WeeklyPlanPage } from './components/WeeklyPlan';
import { GuideOverlay } from './components/GuideOverlay';
import { useFeatureGuide } from './useFeatureGuide';

const stageNames = ['First picks', 'Senses', 'Tastes', 'Refined picks'];
const recoveryOptions: { route: RecoveryRoute | 'manual'; title: string; description: string; icon: IconName }[] = [
  { route: 'different', title: 'Something different', description: 'A fresh direction.', icon: 'shuffle' },
  { route: 'easier', title: 'Something easier', description: 'Less effort. Still delicious.', icon: 'chef' },
  { route: 'choose', title: 'Help me choose', description: 'One best pick for you.', icon: 'target' },
  { route: 'familiar', title: 'Something familiar', description: 'Back to comforting favourites.', icon: 'bowl' },
  { route: 'cheaper', title: 'Something cheaper', description: 'Good food on a smaller budget.', icon: 'wallet' },
  { route: 'manual', title: "I'll do it myself", description: 'Open the recipe hub.', icon: 'book' },
];

function Button({ children, onClick, secondary = false, icon, className = '', disabled = false, guide }: {
  children: ReactNode; onClick: () => void; secondary?: boolean; icon?: IconName; className?: string; disabled?: boolean; guide?: string;
}) {
  return <button className={`button ${secondary ? 'button-secondary' : 'button-primary'} ${className}`} onClick={onClick} disabled={disabled} data-guide={guide}>
    {icon && <Icon name={icon} size={21} />}<span>{children}</span>
  </button>;
}

function RecipeFacts({ recipe }: { recipe: Recipe }) {
  return <div className="recipe-facts"><span><Icon name="clock" size={17} />{recipe.minutes} min</span><span><Icon name="people" size={18} />{recipe.servings} servings</span></div>;
}

function Rating({ cue, value, onRate }: { cue: Cue; value?: number; onRate?: (value: number) => void }) {
  return <fieldset className="rating-field"><legend>How much do you fancy this?</legend>
    <div className="rating-options">{[1, 2, 3, 4, 5].map((score) => <label key={score} className={`rating-option ${value === score ? 'selected' : ''}`}>
      {onRate && <input type="radio" name={`rating-${cue.id}`} value={score} checked={value === score} onChange={() => onRate(score)} aria-label={`${score} out of 5 for ${cue.name}`} />}
      <span>{score}</span>
    </label>)}</div>
    <div className="rating-endpoints"><span>Not for me</span><span>Yes, please</span></div>
  </fieldset>;
}

function RecipePrice({ recipe }: { recipe: Recipe }) {
  return <span className="recipe-price" data-guide="recipe-price" title="Estimated cost for the whole recipe">Est. {getDemoRecipeCost(recipe.id)} total</span>;
}

function DishContent({ recipe, simplePrep, screen, premium, balancing, expanded, onDiscoverMore, spiceButton }: {
  recipe: Recipe; simplePrep: boolean; screen: Screen; premium: boolean; balancing: boolean;
  expanded: boolean; onDiscoverMore: () => void; spiceButton: ReactNode;
}) {
  return <>
    <div className="card-photo"><Photo kind={recipe.photo} />
      <span className={balancing ? 'sticker sticker-lime' : 'sticker'}>{balancing ? 'Balance my week' : `${recipe.minutes} MIN`}</span>
      {screen === 'initial' && spiceButton}
      <Mascot className="card-mascot" />
    </div>
    <div className="card-copy">
      <div className="priced-title"><h2>{recipe.name}</h2>{premium && <RecipePrice recipe={recipe} />}</div>
      <div className="tag-row"><span className="tag"><Icon name="chef" size={16} />{simplePrep ? 'Simple prep' : recipe.cuisine}</span><span className="tag"><Icon name="people" size={16} />{recipe.servings} servings</span>{balancing && <span className="tag">{recipe.minutes} min</span>}</div>
      {balancing ? <>
        <p><strong>Demo card.</strong> This veggie pick always appears here. Our sample cook has had a few meaty dinners.</p>
        <button className="card-link" data-guide="discover-more" disabled={expanded} onClick={onDiscoverMore}>
          {expanded ? 'More veggie dishes added' : 'Discover more'}<Icon name={expanded ? 'check' : 'arrow-right'} size={16} />
        </button>
      </> : <p>{recipe.tagline}</p>}
      {screen === 'refined' && <p className="refined-note"><Icon name="spark" size={16} />A fresh set to explore.</p>}
      {screen !== 'initial' && spiceButton}
    </div>
  </>;
}

function CueContent({ cue, value, sensory, onRate }: { cue: Cue; value?: number; sensory: boolean; onRate?: (value: number) => void }) {
  return <>
    <div className="card-photo cue-photo"><Photo kind={cue.photo} /><span className={`sticker ${sensory ? 'sticker-coral' : 'sticker-lime'}`}>{cue.category.toUpperCase()}</span><Mascot className="card-mascot" /></div>
    <div className="card-copy cue-copy"><h2>{cue.name}</h2><p>{cue.description}</p><Rating cue={cue} value={value} onRate={onRate} /></div>
  </>;
}

export default function App() {
  const { state, dispatch: updateFlow, switchAccount, deleteSelection } = useDemoAccount();
  const appRoot = useRef<HTMLDivElement>(null);
  const guide = useFeatureGuide(state, appRoot);
  const premium = state.tier === 'premium';
  const mainContent = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const doneDialog = useRef<HTMLDialogElement>(null);
  const keepViewing = useRef<HTMLButtonElement>(null);
  const scrollByDepth = useRef<number[]>([]);
  const returnScroll = useRef(0);
  const previousPage = useRef(state.screen);

  // Measure the outgoing page before a shorter destination can clamp its scroll position.
  function dispatch(action: FlowAction) {
    scrollByDepth.current[state.history.length] = window.scrollY;
    returnScroll.current = action.type === 'BACK' ? scrollByDepth.current[state.history.length - 1] ?? 0 : 0;
    updateFlow(action);
  }

  const recipeId = activeRecipeId(state);
  const recipe = recipeId ? recipeById(recipeId) : null;
  const stage = ['initial', 'senses', 'tastes', 'refined'].indexOf(state.screen) + 1;
  const cueStage = state.screen === 'senses' || state.screen === 'tastes';
  const cueContinueLabel = state.screen === 'senses' ? 'Choose cuisines & ingredients' : 'Find my dishes';
  const cues = state.screen === 'tastes' ? tasteCues.filter(cue => cue.category === state.tasteCategory) : sensoryCues;
  const cueIndex = state.screen === 'tastes' ? state.indexes.tastes : state.indexes.senses;
  const cueAtEnd = cueIndex === cues.length;
  const cue = cues[cueAtEnd ? cues.length - 1 : cueIndex];
  const currentIndex = state.screen === 'assisted' ? state.indexes.assisted : state.screen === 'refined' ? state.indexes.refined : state.indexes.initial;
  const singleChoice = state.screen === 'assisted' && state.recoveryRoute === 'choose';
  const dishAtEnd = !singleChoice && currentIndex === dishBatch(state).length;
  const next = () => dispatch(cueStage ? { type: 'NEXT_CUE', count: cues.length } : { type: 'NEXT' });
  const previous = () => dispatch({ type: 'PREVIOUS' });
  const commit = () => dispatch({ type: 'COMMIT', id: newSelectionId(), selectedAt: new Date().toISOString() });
  const allCues = [...sensoryCues, ...tasteCues];
  const ratedCues = allCues.filter(item => state.ratings[item.id] !== undefined);
  const isRecipe = state.screen === 'recipe';
  const isAccountPage = ['settings', 'loved-food', 'profile', 'stats'].includes(state.screen);
  const showBack = state.screen !== 'home' && state.history.length > 0;

  function openSwaps(recipeId: string) {
    dispatch({ type: 'OPEN_SWAPS', recipeId, now: Date.now() });
  }

  function spiceButton(recipeId: string) {
    if (!premium || !getEligibleSwaps(recipeId, state.selections).length) return null;
    return <button className="card-link spice-link" data-guide="spice" onClick={() => openSwaps(recipeId)}>
      <Icon name="spark" size={16} />Spice it up
      {state.screen === 'initial' && <Icon name="arrow-right" size={16} />}
    </button>;
  }

  const visibleRecipes = recipes.filter(item =>
    (premium || !item.premiumDemoOnly) && (state.category === 'All' || item.category === state.category)
    && item.name.toLowerCase().includes(state.search.trim().toLowerCase()));
  const previousScreen = state.history.at(-1)?.screen;
  const previewBack = previousScreen === 'recipe' ? 'Back to main recipe' : previousScreen === 'swaps' ? 'Back to swaps' : 'Back to recipe hub';

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.tier = state.tier;
    const color = getComputedStyle(root).getPropertyValue('--page-background').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [state.tier]);

  useLayoutEffect(() => {
    const pageTitles: Partial<Record<typeof state.screen, string>> = {
      home: 'Home', hub: 'I know what to cook!', settings: 'Settings', 'loved-food': 'Loved food',
      profile: 'Your profile', stats: 'Your cooking stats', 'week-plan': 'plan my week!', swaps: 'Spice it up',
    };
    document.title = `${pageTitles[state.screen] ?? recipe?.name ?? 'Find your next good meal'} | WhatTheCook`;
    if (previousPage.current === state.screen) return;
    previousPage.current = state.screen;
    (heading.current ?? mainContent.current)?.focus({ preventScroll: true });
    window.scrollTo({ top: returnScroll.current, behavior: 'instant' });
  }, [state.screen]);

  const title = (text: ReactNode, className = '') => <h1 ref={heading} tabIndex={-1} className={className}>{text}</h1>;
  const intro = (label: string, text: ReactNode, description: string) => <div className={stage ? 'focus-intro stage-intro' : 'focus-intro'}>
    <div className="eyebrow"><span className="little-spark" aria-hidden="true">✳</span>{label}</div>
    {title(text)}<p className="intro-copy">{description}</p>
    {stage > 0 && <div className="stage-progress" aria-label={`Stage ${stage} of 4: ${stageNames[stage - 1]}`}>
      {stageNames.map((name, index) => <span key={name} className={index + 1 <= stage ? 'complete' : ''} title={name} />)}
    </div>}
  </div>;

  return <div ref={appRoot} className={`app screen-${state.screen}`}>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="brand-wrap">
        {showBack && <button className="icon-button header-back" aria-label="Back" onClick={() => dispatch({ type: 'BACK' })}><Icon name="arrow-left" /></button>}
        {isRecipe ? <div className="brand"><Mascot /><span>WhatTheCook</span></div> : <button className="brand" aria-label="WhatTheCook home" onClick={() => dispatch({ type: 'GO_HOME' })}><Mascot /><span>WhatTheCook</span></button>}
      </div>
      {state.screen === 'home' ? <button className="icon-button home-settings" aria-label="Settings" onClick={() => dispatch({ type: 'OPEN_SETTINGS' })}>
        <Icon name="settings" size={22} />
      </button> : !isRecipe && !isAccountPage && <nav className="header-nav" aria-label="Main navigation">
        {!['assisted', 'exhausted'].includes(state.screen) && <button className={stage > 0 ? 'active' : ''} onClick={() => dispatch({ type: 'START_DISCOVERY' })}>Find my food</button>}
        <button className={['hub', 'preview'].includes(state.screen) ? 'active' : ''} onClick={() => dispatch({ type: 'OPEN_HUB' })}>Recipe hub<Icon name="arrow-right" size={16} /></button>
      </nav>}
      {isRecipe && <span className="header-note"><Icon name="check" size={17} />A good choice.</span>}
    </header>

    <main id="main" ref={mainContent} tabIndex={-1} className="main-content" aria-label={state.screen === 'home' ? 'Dashboard' : undefined}>
      {state.screen === 'settings' && <SettingsPage headingRef={heading} tier={state.tier} onSwitchAccount={tier => {
        scrollByDepth.current = [];
        returnScroll.current = 0;
        switchAccount(tier);
      }}
        onOpenProfile={() => dispatch({ type: 'OPEN_PROFILE' })} onOpenGallery={() => dispatch({ type: 'OPEN_LOVED_FOOD' })} onReplayGuide={guide.replay} />}
      {state.screen === 'profile' && <ProfilePage headingRef={heading} tier={state.tier} onOpenStats={() => dispatch({ type: 'OPEN_STATS' })} />}
      {state.screen === 'stats' && <CookingStatsPage headingRef={heading} selections={state.selections} />}
      {state.screen === 'week-plan' && <WeeklyPlanPage headingRef={heading} selections={state.selections} />}
      {state.screen === 'loved-food' && <LovedFoodPage headingRef={heading} selections={state.selections} onDelete={deleteSelection} onOpenSwaps={premium ? openSwaps : undefined} />}
      {state.screen === 'home' && <ChefDashboard tier={state.tier} open={state.homeChoicesOpen}
        onOpen={() => dispatch({ type: 'OPEN_HOME_CHOICES' })} onRoute={type => dispatch({ type })} />}

      {(['initial', 'refined', 'assisted'].includes(state.screen)) && <section className="focus-layout">
        {state.screen === 'initial' ? intro('STAGE 1 OF 4 · FIRST PICKS', <>Your next<br />strong contender.</>, 'A few ideas to get you started.')
          : state.screen === 'refined' ? intro('STAGE 4 OF 4 · REFINED PICKS', <>More your<br />kind of thing.</>, "A little closer to what you're craving.")
          : singleChoice ? intro('HELP ME CHOOSE', <>One good<br />call.</>, "Here's our pick for you.")
          : intro(recoveryOptions.find(option => option.route === state.recoveryRoute)!.title.toUpperCase(), state.recoveryRoute === 'easier' ? <>Less fuss.<br />Still delicious.</> : state.recoveryRoute === 'familiar' ? <>A little<br />familiar comfort.</> : state.recoveryRoute === 'cheaper' ? <>Big flavour.<br />Small spend.</> : <>A fresh<br />direction.</>, 'One more little helping of ideas.')}
        <div className="focus-body">
          <SwipeCard key={state.screen} cards={dishBatch(state).map((id, index) => ({
            key: id, render: insertCards => <DishContent recipe={recipeById(id)} simplePrep={state.screen === 'initial' || singleChoice} screen={state.screen}
              premium={premium} balancing={premium && state.screen === 'initial' && index === 0} expanded={state.balanceExpanded}
              onDiscoverMore={insertCards} spiceButton={spiceButton(id)} />,
          }))} index={currentIndex} single={singleChoice} onNext={next} onPrevious={previous} canPrevious={currentIndex > 0}
            onContinue={() => dispatch({ type: 'CONTINUE' })}
            continueLabel={state.screen === 'initial' ? 'Choose flavours & textures' : state.screen === 'refined' ? 'What else can I try?' : 'Continue'}
            onInsert={premium && state.screen === 'initial' && !state.balanceExpanded && currentIndex === 0 ? () => dispatch({ type: 'DISCOVER_MORE' }) : undefined}
            actions={inserting => <div className={`action-row ${singleChoice ? 'single-actions' : 'action-row-primary'}`}>
              {singleChoice && <Button secondary icon="close" onClick={() => dispatch({ type: 'REJECT' })}>Not this one</Button>}
              <Button icon="check" onClick={commit} disabled={inserting} guide="dish-commit">Let's cook it</Button>
            </div>} />
          {state.screen === 'refined' && !dishAtEnd && <button className="text-link recovery-link" onClick={() => dispatch({ type: 'OPEN_RECOVERY' })}>What would help?</button>}
          <p className="sr-only" aria-live="polite">{dishAtEnd ? 'Nothing catches your eye?' : recipe?.name}</p>
        </div>
      </section>}

      {cueStage && <section className="focus-layout preference-layout">
        {state.screen === 'senses' ? intro('STAGE 2 OF 4 · SENSES', <>What feels<br />like a yes?</>, 'Rate each cue. You can like more than one.')
          : intro('STAGE 3 OF 4 · TASTES', <>Your kind<br />of flavour.</>, 'Rate a few favourites. Mix and match.')}
        <div className="focus-body">
          {state.screen === 'tastes' && <div className="taste-tabs" aria-label="Preference categories">{['Cuisine', 'Protein', 'Ingredients'].map(category => <button key={category} aria-pressed={category === state.tasteCategory} onClick={() => { if (category !== state.tasteCategory) dispatch({ type: 'SET_TASTE_CATEGORY', value: category }); }}>{category}</button>)}</div>}
          <SwipeCard key={`${state.screen}-${state.tasteCategory}`} index={cueIndex} loop onNext={next} onPrevious={previous} canPrevious={cueIndex > 0}
            onRestart={() => dispatch({ type: 'RESTART_CUES' })}
            onContinue={() => dispatch({ type: 'CONTINUE' })}
            continueLabel={cueContinueLabel}
            cards={cues.map(item => ({ key: item.id, render: () => <CueContent cue={item} value={state.ratings[item.id]} sensory={state.screen === 'senses'} /> }))}
            belowCard={ratedCues.length > 0 && <div className="rating-history" aria-label="Your ratings">{ratedCues.map(item => <span className="tag" key={item.id}>{item.name}<b>{state.ratings[item.id]}</b></span>)}</div>}>
            <CueContent cue={cue} value={state.ratings[cue.id]} sensory={state.screen === 'senses'} onRate={value => dispatch({ type: 'RATE', cueId: cue.id, value })} />
          </SwipeCard>
          {!cueAtEnd && <div className="action-row action-row-primary"><Button icon="check" guide="cue-next" onClick={() => dispatch({ type: 'CONTINUE' })}>{cueContinueLabel}</Button></div>}
          <p className="optional-hint">Rate as many or as few as you like.</p><p className="sr-only" aria-live="polite">{cueAtEnd ? 'You have reached the end of the deck' : `${cue.category}: ${cue.name}`}</p>
        </div>
      </section>}

      {state.screen === 'recovery' && <section className="focus-layout recovery-layout">
        <div className="recovery-heading">{intro("LET'S FIND YOUR WAY IN", <>What would<br />help?</>, 'No wrong answers. We can try another angle.')}<Mascot pose="thinking" className="recovery-mascot" /></div>
        <div className="recovery-options">{recoveryOptions.filter(option => premium || option.route !== 'cheaper').map(option => <button key={option.route} data-guide={option.route === 'cheaper' ? 'cheaper' : undefined} className={`recovery-option ${option.route === 'choose' ? 'featured' : ''}`} onClick={() => option.route === 'manual' ? dispatch({ type: 'OPEN_HUB' }) : dispatch({ type: 'CHOOSE_RECOVERY', route: option.route })}>
          <span className="recovery-icon"><Icon name={option.icon} size={32} /></span><span><strong>{option.title}</strong><small>{option.description}</small></span><Icon name="arrow-right" size={23} />
        </button>)}</div>
      </section>}

      {state.screen === 'exhausted' && <section className="exhausted-layout">
        <div className="eyebrow">NO PRESSURE</div>{title(<>Sorry, we<br />missed the spot.</>)}<Mascot pose="reading" className="apology-mascot" /><p className="intro-copy">You can pick something yourself<br />in the recipe hub.</p><Button icon="arrow-right" onClick={() => dispatch({ type: 'OPEN_HUB' })}>I'll do it myself</Button>
      </section>}

      {state.screen === 'hub' && <section className="hub-layout">
        <div className="hub-heading"><div><div className="eyebrow">THE RECIPE HUB</div>{title('I know what to cook!')}<p className="intro-copy">Your call. Browse something good.</p></div><Mascot /></div>
        <div className="hub-tools"><label className="search-box"><Icon name="search" size={23} /><span className="sr-only">Search for a dish</span><input type="search" placeholder="Search for a dish" value={state.search} onChange={event => dispatch({ type: 'SET_SEARCH', value: event.target.value })} /></label>
          <div className="category-filters" aria-label="Recipe categories">{['All', 'Pasta', 'Rice', 'Soups', 'Sides'].map(category => <button key={category} aria-pressed={state.category === category} onClick={() => dispatch({ type: 'SET_CATEGORY', value: category })}>{category}</button>)}</div>
        </div>
        <h2 className="section-title">{state.search.trim() ? 'Search results' : state.category === 'All' ? 'All recipes' : state.category}</h2>
        <div className="recipe-grid">{visibleRecipes.map(item => <article className="hub-card" key={item.id}>
          <div className="hub-card-photo"><Photo kind={item.photo} /></div><div className="hub-card-copy">
            <div className="priced-title"><h3>{item.name}</h3>{premium && <RecipePrice recipe={item} />}</div>
            <span className="hub-time"><Icon name="clock" size={16} />{item.minutes} min{premium && ` · ${item.servings} servings`}</span>
            <button className="preview-action" onClick={() => dispatch({ type: 'OPEN_PREVIEW', recipeId: item.id })} aria-label={`Preview ${item.name}`}>Preview<Icon name="arrow-right" size={21} /></button>
            {spiceButton(item.id)}
          </div>
        </article>)}</div>
        {visibleRecipes.length === 0 && <div className="empty-state"><Icon name="search" size={38} /><h2>Nothing in this corner.</h2><p>Try another dish name or browse all recipes.</p><Button onClick={() => { dispatch({ type: 'SET_SEARCH', value: '' }); dispatch({ type: 'SET_CATEGORY', value: 'All' }); }}>Show all recipes</Button></div>}
      </section>}

      {state.screen === 'swaps' && recipe && <section className="focus-layout swap-layout">
        <div>{intro('INGREDIENT SWAPS', 'Spice it up', `Fancy a twist on ${recipe.name}? Pick a swap to preview the recipe.`)}</div>
        <div className="swap-list">{getDemoSwaps(recipe.id).map(swap => {
          const variation = recipeById(swap.recipeId);
          return <button key={variation.id} className="swap-option" onClick={() => dispatch({ type: 'OPEN_VARIATION', recipeId: variation.id })}>
            <span className="swap-photo"><Photo kind={variation.photo} /></span>
            <span className="swap-details"><span className="swap-ingredient">{swap.ingredient}</span>
              <strong>{variation.name}</strong><RecipePrice recipe={variation} /><span>{variation.servings} servings · {variation.minutes} min</span>
            </span><Icon name="arrow-right" size={21} />
          </button>;
        })}</div>
      </section>}

      {state.screen === 'preview' && recipe && <section className="preview-layout">
        <div className="preview-intro"><button className="text-link back-link" onClick={() => dispatch({ type: 'BACK' })}><Icon name="arrow-left" size={18} />{previewBack}</button><div className="eyebrow">RECIPE PREVIEW</div><div className="priced-title">{title(recipe.name)}{premium && <RecipePrice recipe={recipe} />}</div><RecipeFacts recipe={recipe} /><p className="intro-copy">{recipe.description}</p>{spiceButton(recipe.id)}</div>
        <div className="preview-visual"><Photo kind={recipe.photo} /><span className="sticker">{recipe.minutes} MIN</span><Mascot className="card-mascot" /></div>
        <div className="preview-details"><section><h2><Icon name="chef" />What you'll need</h2><div className="ingredient-preview">{recipe.ingredients.map(ingredient => <span className="tag" key={ingredient}>{ingredient}</span>)}</div></section><section><h2><Icon name="spark" />The idea</h2><p>{recipe.method[0]} {recipe.method.at(-1)}</p></section><div className="action-row"><Button secondary onClick={() => dispatch({ type: 'BACK' })}>{previewBack}</Button><Button icon="check" guide="preview-commit" onClick={commit}>Let's cook it</Button></div></div>
      </section>}

      {isRecipe && recipe && <section className="full-recipe" key={recipe.id}>
        <div className="recipe-heading"><span className="choice-badge"><Icon name="check" size={17} />GOOD CHOICE</span><div className="priced-title">{title(recipe.name)}{premium && <RecipePrice recipe={recipe} />}</div><RecipeFacts recipe={recipe} /></div>
        <div className="recipe-banner"><Photo kind={recipe.photo} /><Mascot className="card-mascot" /></div>
        <div className="recipe-sections"><section className="recipe-panel ingredients-panel"><h2>Ingredients</h2><ul>{recipe.ingredients.map(ingredient => <li key={ingredient}><span className="ingredient-dot" />{ingredient}</li>)}</ul></section>
          <section className="recipe-panel method-panel"><h2>Method</h2><ol>{recipe.method.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol></section>
          <section className="recipe-panel nutrition-panel"><div><h2>Nutrition</h2><p className="muted">Illustrative values · per serving</p></div><dl className="nutrition-grid"><div><dt>Energy</dt><dd>{recipe.nutrition.kcal}<small>kcal</small></dd></div><div><dt>Protein</dt><dd>{recipe.nutrition.protein}<small>g</small></dd></div><div><dt>Carbs</dt><dd>{recipe.nutrition.carbs}<small>g</small></dd></div><div><dt>Fat</dt><dd>{recipe.nutrition.fat}<small>g</small></dd></div></dl></section>
          {state.sideIds.length > 0 && <section className="recipe-panel pairing-panel"><div className="section-heading"><h2>Fancy a side?</h2><span className="optional-tag">Optional</span></div>
            {state.sideIds.map(id => {
              const side = recipeById(id);
              return <div className="side-recommendation" key={id}>
                <div className="side-photo"><Photo kind={side.photo} /></div>
                <div className="side-details"><div className="priced-title"><h3>{side.name}</h3><RecipePrice recipe={side} /></div>
                  <span className="hub-time"><Icon name="clock" size={16} />{side.minutes} min · {side.servings} servings</span>
                  <button className="button button-secondary" data-guide="side-preview" aria-label={`Preview ${side.name}`} onClick={() => dispatch({ type: 'OPEN_SIDE_PREVIEW', recipeId: id })}>Preview side</button>
                  {spiceButton(id)}
                </div>
              </div>;
            })}
          </section>}
        </div>
        <div className="recipe-finish"><Button onClick={() => { doneDialog.current?.showModal(); keepViewing.current?.focus(); }}>Done</Button><p>Finished choosing? Confirm your pick to head Home.</p></div>
        <dialog ref={doneDialog} className="done-dialog" aria-labelledby="done-dialog-title" aria-describedby="done-dialog-description">
          <div className="eyebrow">ALL SET?</div><h2 id="done-dialog-title">Confirm your selection?</h2>
          <p className="dialog-pick"><Icon name="check" size={20} /><strong>{recipe.name}</strong></p>
          <p id="done-dialog-description">Confirming will take you back to the main dashboard.</p>
          <div className="dialog-actions">
            <button ref={keepViewing} type="button" className="button button-secondary" onClick={() => doneDialog.current?.close()}>Keep viewing recipe</button>
            <Button onClick={() => { doneDialog.current?.close(); dispatch({ type: 'DONE' }); }}>Confirm &amp; go home</Button>
          </div>
        </dialog>
      </section>}
    </main>
    {state.screen !== 'home' && <footer className="site-footer"><span>WhatTheCook</span><p>Frontend demo · Sample recipes &amp; images</p><span className="footer-spark" aria-hidden="true">✳</span></footer>}
    {guide.active && <GuideOverlay key={guide.active.group.id}
      target={guide.active.target} title={guide.active.group.steps[guide.active.step].title}
      description={guide.active.group.steps[guide.active.step].description}
      step={guide.active.step} total={guide.active.group.steps.length}
      onNext={guide.next} onBack={guide.back} onSkip={guide.skip} />}
  </div>;
}
