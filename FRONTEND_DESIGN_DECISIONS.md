base on the following description, I'd like you to design and generate a few snapshots of how the frontend would look like, no actual frontend code, just images.

# App Style & Theme Summary: WhatTheCook

## Vibe & Personality

A witty, high-energy, and ultra-relatable culinary companion. It replaces clinical recipe databases with a playful, cheeky, and empathetic personality that treats meal-planning fatigue like a problem to be solved with humor and zero judgment.

## Visual Design & UI

- **Color Palette:** High-contrast and energetic. Warm butter yellow or electric orange (to stimulate appetite), paired with deep charcoal/midnight blue backgrounds, and punchy accent colors like hot coral or lime.
- **Typography:** Chunky, friendly sans-serif headings with rounded or quirky letterforms, paired with clean, highly readable body text.
- **Theme Mode:** Rich, warm dark mode by default to feel cozy and inviting during evening meal planning.

## Tone of Voice & Copywriting

- Conversational, humorous, and empathetic (e.g., acknowledging exhaustion or laziness with categories like *"The 'I Survived Monday' Emergency Pasta"*).
- Playful micro-copy instead of boring system states (e.g., *"Interrogating the fridge..."* instead of "Loading...").

## Core Experience & Interactions

- **Gamified & Snappy:** Interactive, swipe-based discovery or quick-choice flows that feel like a game rather than scrolling through endless lists.
- **Anti-Routine:** Algorithms designed to actively break users out of their culinary comfort zones and food fatigue.
- **Visuals:** Bold vector illustrations with a humorous edge (e.g., expressive food characters) and celebratory micro-interactions when a meal choice is locked in.

## First frontend demonstration: user-confirmed choices (12 November 2026)

The user confirmed the following choices for the first frontend demonstration. Batch counts and rating controls remain provisional demo defaults rather than final product requirements.

- Build a mobile-first responsive web app using React and TypeScript, supporting mobile and desktop.
- Use three dishes per batch and independent 1–5 ratings. Users may continue from preference stages without rating every cue.
- A left swipe moves forward; a right swipe revisits the previous card. Only the explicit **Let's cook it** action commits to a dish.
- Use short slide/tilt transitions and a subtle selection celebration, respecting reduced-motion settings.
- Keep only the primary action in each discovery stage's bottom action row while viewing a card: **Let's cook it** in Stages 1 and 4, **Choose cuisines & ingredients** in Stage 2, and **Find my dishes** in Stage 3. At an end frame, hide the outside action row and use the inside progression button named in the 26 November 2026 decision below. Remove the separate **Not this one**, **Next cue**, and **Next card** buttons from those rows; swiping handles browsing.
- Provide a top-left Back action on every page that has a previous page, except the main dashboard, which must never show Back. Return to the actual previous page, including all four recovery directions, their apology states, and the shared manual recipe hub. The destination must follow the route the user took rather than a fixed Home shortcut.
- Clicking **Done** after selecting a dish opens a confirmation window that confirms the selection and explains that continuing returns to the main dashboard. Cancelling keeps the recipe open; confirming returns Home. Apply this to main and side recipes.
- Every card deck shows the actual number of remaining cards, including the current front card, with a maximum of five visible cards. Two remaining cards show two layers, four show four, and five or more show five. Apply this consistently to dish and preference decks, updating the stack as the user browses.
- Use the same staggered flight from the left when a deck first appears, including Stage 1 from the dashboard. Deal the back cards first and land the current card on top.
- Recurring decks stop at an end frame after their final card and re-deal only when the user chooses to restart, as specified in the 25 November 2026 decision below. Preserve the five-card visible stack cap and respect reduced-motion settings.

## Settings and Loved food (18 November 2026)

Use the current visual style for Settings, with an account view and one option to open Loved food. Follow the [approved Loved food gallery snapshot](output/design-snapshots/2026-11-18-loved-food/loved-food-gallery-v2.png) for the history view. It shows a two-column grid with rounded cream borders, food photographs, and dark panels bearing the dish names.

The gallery shows only dishes the user has chosen.

Pressing and holding a saved dish card makes it grow. Once selected, it shrinks back to its original size with a brief shake and shows a delete button in its top-left corner. The button removes the selected choice from Loved food.

## Free and Premium colors (22 November 2026)

Use the tier’s background color throughout the app, including the dashboard. Both dashboards feature the same coral-red tomato chef with lime-green leaves, black outlines, a tall pleated hat, and one hand under its chin. The hat colors distinguish the two versions of the illustration.

| Tier | App background | Homepage chef’s hat | Visual reference |
| --- | --- | --- | --- |
| Free | Pure black (`#000000`) | Warm white throughout, including the hatband | [Free mascot](output/design-snapshots/2026-11-21-tomato-chef/thinking-tomato-chef-pleated-hat.png) |
| Premium | Deep wine red (`#28151D`) | Warm ivory (`#FFF1D6`) with a matte champagne-gold hatband (`#E6BF79`) | [Premium mascot](output/design-snapshots/2026-11-22-premium-tomato-chef/thinking-tomato-chef-premium.png) |

## Dashboard reveal (22 November 2026)

At rest, the dashboard shows the app icon and name at the top left, Settings at the top right, and the tier’s tomato chef. Keep the chef horizontally centred with its feet just above the bottom edge as the window changes size.

Activating the chef zooms towards the point where the hat meets the tomato’s head. The hat opens at an angle. Rounded buttons rise one at a time from beneath it and continue floating in a circular arrangement at the centre of the screen. The buttons show just their route names. Free offers **what should I cook?** and **I know what to cook!**. Premium also offers **plan my week!**.

Both tiers use the same body beneath their hats. The resting brim covers the upper leaves and short curved stem. Lifting either hat reveals the whole leafy crown. [Approved hatless chef](src/assets/chef/body.webp)

## Dashboard option wording (25 November 2026)

Following feedback that the original route names were unclear to first-time users, the user approved these exact labels:

- **what should I cook?** opens personalized discovery.
- **I know what to cook!** opens the shared recipe hub for browsing and searching.
- **plan my week!** opens the weekly menu and appears only on Premium.

The first two options remain available in both tiers. This wording change preserves the existing route behavior and the minimal presentation of the choices.

## Homepage interaction cues (25 November 2026)

While the chef rests, show a floating white cloud with the exact wording **“whats on your mind?”**. A white arrow curves gently down and left from the cloud towards the mascot and gently moves along that direction. A white outline around the whole mascot softly brightens and dims. Keep the cloud, arrow, and outline simple and cartoon-like to match the chef.

Apply these cues to both tiers. Activating either the cloud or the mascot starts the meal-choice reveal and removes the cues. With reduced motion enabled, keep the cues visible and still.

## Premium Stage 1 card insertion (22 November 2026)

Tapping **Discover more** on **Balance my week** slides the front card to the left. The original recommendations stay underneath while additional balancing suggestions fly in from the left, one at a time, using the deck’s entrance animation. With the 26 November refinement, explain that the card helps balance recent picks and that **Discover more** offers more balancing options; the concept is not restricted to vegetable dishes. The current demo still uses vegetable fixtures as its example. Deal them back to front so the first new suggestion lands last, ready to browse. With reduced motion enabled, show that suggestion immediately.

## Recurring deck end frame (25 November 2026)

Advancing past the final card of a recurring deck shows a plain frame matching the actual card’s responsive bounds, border, and rounded corners. With the 26 November 2026 refinement, centre these elements in this order:

- **You have reached the end of the deck**
- A button labelled **back to the top of the deck?**
- **or swipe right to go back.**
- A progression button in the same style as the restart button: **Choose cuisines & ingredients** in Stage 2 or **Find my dishes** in Stage 3

Swiping right or using the previous-card arrow returns to the final card. Forward navigation from the end frame does not wrap. Only the restart button triggers the existing re-deal animation: cards fly in from the left, with the last card returning first at the back and the first card returning last on top. Reduced motion shows the first card immediately on restart.

Apply this to the Stage 2 sensory deck and each Stage 3 category deck in both tiers. Preserve ratings and keep category tabs available. The outside **Choose cuisines & ingredients** and **Find my dishes** actions remain available while viewing actual cues; at an end frame, the same action appears inside the frame after the swipe-back line, as specified below.

## Finite dish-deck end frame (25 November 2026)

Stage 1, Stage 4, and multi-card assisted recovery decks stop after the last dish at a plain frame matching the actual card’s responsive bounds, border, and rounded corners. Centre these elements inside it:

- **Nothing catches your eye?**
- A progression button labelled **Choose flavours & textures** in Stage 1, **What else can I try?** in Stage 4, or **Continue** in multi-card assisted recovery
- **Swipe right to review these options.**

Hide the outside dish-action row while this frame is shown. Swiping right or using the previous-card arrow restores the final dish and its actions. Forward navigation from the frame does not advance the flow. Only the inside progression button opens the next destination: **Choose flavours & textures** opens Stage 2 from Stage 1, **What else can I try?** opens **What would help?** from Stage 4, and **Continue** opens the apology from a multi-card assisted recovery batch. Back from that destination restores the end frame.

Apply this in both tiers, including Premium’s expanded balancing deck and **Something cheaper** recovery. Multi-card assisted recovery offers **Let's cook it** to commit and swiping to pass; remove **Not this one** from these batches. The single **Help me choose** result keeps **Not this one** and **Let's cook it**, has no swiping or end frame, and opens the apology directly when rejected. The recurring Stage 2 and Stage 3 restart frames remain as specified above.

## Discovery progression labels (26 November 2026)

Use these exact labels in both tiers. The labels describe the existing destinations; they do not change progression behavior.

| Location | Button label | Destination |
| --- | --- | --- |
| Stage 1 end frame, including Premium’s expanded balancing deck | **Choose flavours & textures** | Stage 2 sensory preferences |
| Stage 2 regular action and end frame | **Choose cuisines & ingredients** | Stage 3 preferences |
| Stage 3 regular action and each category end frame | **Find my dishes** | Refined dishes |
| Stage 4 end frame | **What else can I try?** | **What would help?** recovery choices |
| Multi-card assisted recovery end frame | **Continue** | Apology |

In each preference end frame, keep the heading, restart button, **or swipe right to go back.**, and progression button centred in that order. Style the progression button like **back to the top of the deck?**. Hide the duplicate outside action only at the end frame; keep it while viewing actual cues. These preference actions open no confirmation dialog. Preserve ratings, category tabs, swipe-back review, the explicit restart animation, and Back behavior. The Full Recipe View’s **Done** action and the single **Help me choose** route remain unchanged.

The regular **Choose cuisines & ingredients** and **Find my dishes** buttons are text-only. Remove their tick icons in both tiers. Keep their existing end-frame actions text-only.

## Contextual first-use guide (26 November 2026)

The user approved contextual guidance in short groups, shown when the relevant controls are first encountered. These are user-confirmed design requirements; implementation status belongs in the README and source. **Do not add a Home guide.** Keep the existing homepage chef, cloud, arrow, outline, and reveal behavior unchanged.

Use a dimmed screen with a spotlight around the live target, a cloud-shaped explanation, and an arrow pointing to that target. Keep the cloud readable and within the responsive viewport. Tapping the screen, spotlight, or callout advances the explanation only; the underlying app must not receive those interactions. Provide **Back**, **Next**, **Skip guide**, and a step counter. Back and Next move between guide steps. Completing a group closes it; introduce other groups as their controls are encountered, without forcing navigation. Guidance never navigates, browses cards, rates, selects, or exports for the user.

Cover swiping and **Let's cook it** on the first dish deck; optional independent ratings and **Choose cuisines & ingredients** in Stage 2; category tabs and **Find my dishes** in Stage 3; and the difference between previewing and explicitly committing from a recipe-hub preview. Use one shared recovery guide in both tiers, outlining the whole recovery-options group. Introduce the directions as choices based on how the user feels or what they fancy, and explicitly say that **I’ll do it myself** opens the recipe hub. Show this shared group once per opening across tier changes; replace the separate Premium **Something cheaper** tip.

Introduce Premium features only when encountered: the balancing card and **Discover more**, **Spice it up** on an eligible dish, whole-recipe prices, optional sides, the weekly plan and PNG export, and cooking stats. Explain the balancing card’s purpose as balancing recent picks and **Discover more** as exploring more balancing options, without limiting the concept to vegetable dishes. Keep explanations consistent with the confirmed feature behavior in [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md#contextual-first-use-guide-26-november-2026).

For the first Premium dish deck, show **Explore the deck**, **Found your meal?** with **Let's cook it**, **Balance your week**, **Discover more balancing options**, and **A price for the whole recipe**, in that order. **Balance your week** spotlights the entire **Balance my week** card and introduces its purpose: balancing recent picks and bringing variety to the week. The next step spotlights only **Discover more** and explains that additional balancing options appear above the usual recommendations. Keep these two explanations in one two-step group, followed by the separate price tip. If the shared dish guide was completed on Free during the same opening, start at the whole balancing card instead of repeating the first two tips. This refinement changes guidance only, preserving the deck and its current fixture data.

Remember seen tips only in memory for the current demo opening. Shared guidance appears once across both tiers during that opening. Reloading or reopening resets it. **Skip guide** suppresses all remaining guidance until reopening or **Replay guide** in Settings. Replay has no right-arrow icon and clears seen and skipped guidance in place without navigating; groups become eligible again as their contexts are encountered.

Wait until target animations settle before measuring and presenting a spotlight. Reposition against the live target after viewport, layout, or scroll changes. Keep controls keyboard-operable, use Escape to skip, and respect reduced-motion settings. Preserve existing end-frame copy, action placement, route connections, and selection behavior.

## Compact discovery and recovery headers (26 November 2026)

Use four small cumulative progress bars above one compact title on discovery pages in both tiers. The current and preceding bars are yellow; the remaining bars are muted. Remove visible stage labels, eyebrow labels, and subheadings. Keep accessible **Stage N of 4** information in hidden text or ARIA.

| Stage | Exact title | Progress appearance |
| --- | --- | --- |
| 1 | **Dishes for you** | One yellow bar, three muted bars |
| 2 | **Flavours & textures** | Two yellow bars, two muted bars |
| 3 | **Cuisines & ingredients** | Three yellow bars, one muted bar |
| 4 | **Your matches** | Four yellow bars |

The recovery chooser title is **What would help?**. Assisted result titles repeat the selected option verbatim, including **Help me choose** and Premium’s **Something cheaper**. The exhausted state title is **Sorry, no match this time**. Use **Recipe hub** on the shared manual page; preserve the separate dashboard route label **I know what to cook!**. Recovery and hub pages show only their title, with no progress bars, eyebrow labels, or subheadings.

Keep the compact header layout and tighter spacing, and let titles wrap naturally without forced line breaks. Make only discovery page titles a little larger and the four progress bars smaller. Preserve their positions and order. Recovery titles and other non-stage compact titles retain their current size. Keep descriptions inside recovery choices and all card details. Preserve end-frame content, navigation, and contextual guidance. Leave swaps, recipe previews, full recipes, weekly plans, and account headers outside this header refinement.

Keep playing cards at consistent dimensions for each viewport, using the current, taller **Balance my week** card as the visual size reference. Changing content must not change card width or height; shorter content may leave blank space. Apply the same dimensions to discovery dishes, sensory and all cuisine/protein/ingredient decks, and every assisted recovery result, including **Help me choose** and Premium’s **Something cheaper**. Resize responsively when the viewport changes. End frames match the actual card bounds, border, and corners. Preserve deck animations, swiping, navigation, and reduced-motion behavior.

The [FigJam compact-header and card-size annotation](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=104-420) links these requirements to the existing flow nodes.

## Premium entry and comparison (27 November 2026)

Add a **Try Premium** button at the top right throughout the Free app. Use the mascot's existing Premium chef hat with its gold stripe, rotated approximately 30 degrees clockwise. Give it a subtle shake or shine effect to attract attention, respecting reduced-motion preferences.

The button opens a **Free vs Premium** page with a direct feature breakdown, showing what each tier includes and what Free does not include. Display **£2.49/month** and **£19.99/year** for Premium.

**Get Premium** switches to the existing Premium demo account and starts from Home. It performs no real transaction; the account switch has the same purpose as choosing Premium in Settings. Keep this demo behavior clear to the user.
