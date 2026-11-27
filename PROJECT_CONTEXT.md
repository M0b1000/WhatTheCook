# WhatTheCook: Project Context

This document records the founder's original idea and the product decisions subsequently confirmed during userflow refinement. Future agents should read it before planning, designing, or implementing the project. It describes intended behavior, not functionality that has already been built.

The confirmed flow and scope below take precedence over older flow assumptions in [FRONTEND_DESIGN_DECISIONS.md](FRONTEND_DESIGN_DECISIONS.md) and concept images. That document remains a visual reference where its guidance is compatible with these decisions. Do not promote unconfirmed suggestions into requirements.

## Original idea

> I am building a personalized, AI-driven cooking assistant designed to solve the universal dilemma of meal-planning fatigue and decision paralysis. By guiding users through an intelligent, low-friction discovery process—rather than just listing random recipes—the software breaks people out of their culinary comfort zones, cleverly utilizes what they already have, and optimizes the decision-making flow to quickly pinpoint what they actually want to eat, complete with instant recipes and prep assistance.

## Product purpose

WhatTheCook helps people answer “What do I actually want to eat?” and move from indecision to a usable recipe. The central problem is the effort of choosing a meal, not simply a lack of recipes.

The product should personalize discovery, narrow choices with little effort, and encourage exploration beyond familiar meals. Ingredient awareness remains part of the broader idea, but a pantry-first journey and weekly meal planning are not the main functions of the Free flow.

## Tier scope

The existing meal-choice flow described below is the complete Free tier. Premium includes this flow and adds six features at the points described under [Premium features](#premium-features). Both tiers use the same rules for previewing, selecting, going Back, and confirming completion from the Full Recipe View.

## Dashboard entry routes

Both accounts open on the resting tomato chef. A floating white cloud reading **“whats on your mind?”**, a moving white arrow, and a softly pulsing white outline invite interaction. Activating either the chef or the cloud reveals the meal choices and dismisses these cues. Settings is available before and after the reveal.

- **what should I cook?** starts personalized discovery for a user who needs help choosing a meal.
- **I know what to cook!** opens a recipe hub for a user who wants to choose a recipe manually. Recovery from discovery uses this same hub, rather than a separate manual-selection experience.
- Premium also offers **plan my week!**, which opens the seven-day menu.

The shared recipe hub displays all recipes by category and allows the user to search for a dish. Tapping a recipe opens a preview for inspection only. From the preview, the user can choose **“Let's cook it”** to commit to that dish or return to the hub. Merely viewing a recipe does not record a positive preference or a committed dish selection.

## Contextual first-use guide (26 November 2026)

The user approved short contextual guide groups when the relevant controls are first encountered. These are confirmed experience requirements, not evidence that every guide has been implemented. **Home has no guide overlay.** Its existing chef, cloud, arrow, and reveal cues remain unchanged.

Dim the current screen, spotlight the live control, and explain it in a cloud-shaped callout with an arrow. Tapping the screen, spotlight, or callout advances only the guidance; it never activates the control underneath. Provide **Back**, **Next**, **Skip guide**, and a step counter. Guide Back and Next change explanations only. Close each completed group and introduce other groups as their controls are encountered, without forcing navigation. The guide must never browse a deck, rate a cue, select a dish, navigate to another page, or export a plan on the user's behalf.

| Context first encountered | What the guide explains |
| --- | --- |
| First dish deck | Swipe left to browse forward and right to review; only **Let's cook it** commits to a dish. |
| Stage 2 | Ratings are optional and independent across multiple cues. **Choose cuisines & ingredients** advances to Stage 3. |
| Stage 3 | Cuisine, Protein, and Ingredients tabs change the active category. **Find my dishes** advances to refined dishes. |
| Recipe-hub preview | Previewing is inspection only; **Let's cook it** makes the selection, and Back returns to browsing. |
| Recovery chooser in both tiers | Outline the whole set of recovery options. Invite a direction based on how the user feels or what they fancy, and explicitly explain that **I’ll do it myself** opens the recipe hub. This is one shared guide group across both tiers. |
| Premium balancing card | First spotlight the whole **Balance my week** card and explain its purpose, then separately spotlight **Discover more**. The button offers additional balancing suggestions while keeping the usual recommendations underneath; suggestions are not restricted to vegetable dishes. |
| Eligible Premium dish | **Spice it up** offers an available ingredient variation for preview. |
| Premium prices | Prices estimate the whole recipe, with servings shown separately. Recovery guidance covers the whole chooser rather than a separate **Something cheaper** tip. |
| Premium side suggestions | Sides are optional; preview and explicitly choose each side. |
| Premium weekly plan | The menu is view-only. **Save week as PNG** exports the complete week. |
| Premium cooking stats | Top meals count explicit selections, and the demo variety score is illustrative. These are not verified cooking records. |

On the first Premium dish deck, use this exact guidance sequence:

1. **Explore the deck**: introduce swiping through the shared dish deck.
2. **Found your meal?**: spotlight **Let's cook it** and explain explicit selection.
3. **Balance your week**: spotlight the entire **Balance my week** card. Explain that it suggests a dish to balance recent picks and bring more variety to the week.
4. **Discover more balancing options**: spotlight the **Discover more** button separately. Explain that it adds more balancing options while the usual recommendations stay underneath.
5. **A price for the whole recipe**: introduce the whole-recipe estimate in a separate following tip.

The two balancing explanations form one two-step group. If shared dish guidance was already completed on Free during this opening, skip the first two explanations and continue with the whole balancing card, its **Discover more** button, and price, in that order. This changes guide order and spotlight targets only; deck behavior and fixture data remain unchanged.

Keep guide progress in memory for the current demo opening only. A reload or reopening starts a fresh guide. Show shared tips once within that opening, including the recovery group across Free/Premium account changes. **Skip guide** skips the entire guide for the rest of the opening, rather than only the current group. **Replay guide** in Settings has no right-arrow icon. It clears seen and skipped guidance in place, then lets contextual groups appear again as their controls are encountered; replay does not navigate automatically.

Wait for deck entrances and other target animations to settle before positioning a spotlight. Anchor the callout and arrow to the live control, remeasure on responsive layout or scroll changes, and keep the explanation and its controls visible on small screens. Guide controls must work with a keyboard; Escape skips the guide. Respect reduced-motion preferences. Preserve all existing selection semantics, deck-end wording, button placement, and navigation behavior.

## Return navigation

The dashboard also opens Settings. Users can see their account there and open **Loved food** to see their history of selected dishes. Each dish the user selects with **“Let's cook it”** belongs in that history. The gallery displays only saved choices. Back from Loved food returns to Settings, and Back from Settings returns to the dashboard.

Users can remove an individual choice from Loved food. Pressing and holding a saved card reveals its top-left delete button. Activating that button removes that occurrence from selection history. A repeat choice of the same dish has its own card.

Every page with a previous page provides a top-left Back button except the main dashboard, which never shows a Back button regardless of how the user reaches it. On other pages, Back returns to the page the user actually visited immediately before it, preserving that page's position and controls. This includes each assisted recovery direction available to the account, every apology state, the shared recipe hub, recipe previews, and the Full Recipe View.

The shared hub must return to its entry point: Home for “I know what to cook!”, “What would help?” for direct manual choice, or the apology page when opened there. Returning from a committed recipe must not undo its selection record or create an additional selection. Confirming Done from the Full Recipe View explicitly ends choosing and returns Home.

## Automatic context and personalization

Use the current time, the user's usual meal type, usual meal amount, and available history to establish context automatically. The intent is to avoid repeatedly asking the user for information the assistant can infer from their profile and history. The precise inference rules and portion signals remain open; the Stage 1 fallback for limited history is defined below.

When the user explicitly commits to a dish, record the dish and selection time. The AI immediately treats that commitment as a positive preference signal and initiates a profile update in the background. This is an assumption of liking based on selection; it is not confirmation that the user cooked or consumed the dish. Do not label this history as verified consumption.

Keep frontend screens and user actions distinct from background context inference, ranking, and profile work. A profile update is not an extra screen or a prerequisite for displaying the recipe. Show the recipe immediately while the profile write proceeds asynchronously.

## Four-stage discovery flow

The current order places sensory preferences before cuisine preferences. An adaptive Stage 3 was suggested but has not been agreed.

| Stage | Confirmed purpose and behavior |
| --- | --- |
| 1. Initial personalized dishes | Present a small batch of personalized dishes with images. The user can select a dish immediately. If the batch ends without a selection, show the end frame; its **Choose flavours & textures** button advances to Stage 2. The fixed batch count remains to be decided. |
| 2. Sensory preferences | Use visual cues to help the user express what appeals to them, including flavour and qualities such as wet, soft, or chewy. Support ratings across multiple cues rather than requiring one exclusive choice. |
| 3. Cuisine and ingredient preferences | Use pictures and ratings to understand preferences for cuisines, meat or protein, and core ingredients. Multiple items can receive ratings. |
| 4. Refined dishes | Present specific dishes with images, refined using the user's context and Stage 2–3 inputs. The user can select a dish or skip it. Retain these skips as context for recovery. After the last dish, the end frame's **What else can I try?** button opens recovery choices. |

When there is little or no favorite-food history, fill the Stage 1 batch with straightforward, uncomplicated dishes appropriate to the current time. Retain any available personalization and diversify the remaining dishes across texture, cuisine, ingredients, and other traits. The threshold for insufficient history, meal-time heuristics, and ranking rules remain open.

Image cues should make preferences easier to express without requiring the user to describe a desired dish upfront. A 1–5 rating scale is proposed for both Stages 2 and 3, but is not a final interface requirement. The final rating controls, any remaining progression details beyond the confirmed end-frame rules below, and number of items shown remain design decisions.

Every card deck visually represents the number of cards remaining, including the current front card, capped at five visible cards. A single remaining card has no cards behind it. This applies to discovery dishes, preference cues, and assisted recovery decks; the stack updates as the user browses forward or backward.

Keep playing cards at one consistent width and height for a given viewport, using the current, taller **Balance my week** card as the visual size reference. Content changes must not make a card grow or shrink; shorter content may leave blank space. Apply the same dimensions across discovery dishes, both preference stages and every category, and all assisted recovery results, including the single **Help me choose** card and Premium’s **Something cheaper** deck. Cards remain responsive when the viewport changes. End frames match the card dimensions, border, and corners. Preserve entrance, swipe, restart, navigation, and reduced-motion behavior.

When a deck is introduced, its cards fly in from the left one by one and build up in the deck position. The current card lands last.

When a recurring deck advances beyond its last card, it stops at a plain end frame matching the actual card’s responsive bounds, border, and rounded corners. Centre these elements in order: the message **“You have reached the end of the deck”**, the button **“back to the top of the deck?”**, the line **“or swipe right to go back.”**, and a progression button styled like the restart button: **“Choose cuisines & ingredients”** in Stage 2 or **“Find my dishes”** in Stage 3. Swiping right or using the previous-card arrow returns to the final card. Advancing again at the end does not wrap to the beginning.

Only the restart button re-deals that deck: cards return from the left in sequence, with the last card first at the back and the first card last on top. With reduced motion enabled, restart immediately shows the first card. Preserve existing ratings and keep category controls available. While viewing actual cues, the outside **Choose cuisines & ingredients** action in Stage 2 and **Find my dishes** action in Stage 3 remain available. Both regular actions are text-only, with no tick icon; their end-frame equivalents remain text-only. Hide those outside actions only at the end frame, where the same action appears inside the frame after the swipe-back line. **Choose cuisines & ingredients** advances from Stage 2 to Stage 3; **Find my dishes** advances from any Stage 3 category to refined dishes. This preference-stage action opens no confirmation dialog and does not finish the meal-choice flow. Returning from a later stage restores the end frame when that was the previous position. This applies to the Stage 2 sensory deck and each Stage 3 category deck in both tiers.

Stage 1, Stage 4, and multi-card assisted recovery decks stop at a plain end frame after the last dish in both tiers. Match the actual card’s responsive bounds, border, and rounded corners. Centre **“Nothing catches your eye?”**, an inside-frame progression button, and **“Swipe right to review these options.”** Hide the outside dish-action row while the end frame is shown. Swiping right or using the previous-card arrow restores the final dish and its actions; forward navigation at the end does not leave the frame.

Only the inside progression button advances from the finite-deck end frame: **Choose flavours & textures** advances from Stage 1 to Stage 2, **What else can I try?** advances from Stage 4 to **“What would help?”**, and **Continue** advances from a multi-card assisted recovery batch to the apology. Back from that destination restores the end-frame position. These rules include Premium’s expanded balancing deck and **“Something cheaper”** recovery. The single **“Help me choose”** result is the exception described below.

### Compact page headers (26 November 2026)

In both tiers, discovery pages show four small progress bars above one compact title. Fill the bars cumulatively in yellow through the current stage, leaving the remaining bars muted. Do not show a visible stage number, eyebrow label, or subheading. Retain accessible **Stage N of 4** information through hidden text or ARIA.

| Discovery page | Exact title | Yellow bars |
| --- | --- | --- |
| Stage 1 | **Dishes for you** | 1 of 4 |
| Stage 2 | **Flavours & textures** | 2 of 4 |
| Stage 3 | **Cuisines & ingredients** | 3 of 4 |
| Stage 4 | **Your matches** | 4 of 4 |

The recovery chooser uses **What would help?**. Each assisted result uses the chosen option verbatim: **Something different**, **Something easier**, **Help me choose**, **Something familiar**, or Premium’s **Something cheaper**. The exhausted state uses **Sorry, no match this time**. The shared manual page uses **Recipe hub**, while its dashboard entry remains **I know what to cook!**. These recovery and hub pages have a title only, without progress bars, eyebrow labels, or subheadings.

Keep the compact header layout and tighter spacing, with natural wrapping and no forced line breaks. Make only the four discovery page titles a little larger and the progress bars smaller, preserving their positions and order. Recovery titles and other non-stage compact titles retain their current size. Preserve descriptions inside recovery options, dish and cue details, deck end frames, navigation, and contextual guidance. This header refinement does not change swaps, recipe previews, full recipes, weekly plans, or account-page headers.

## Recovery when Stage 4 does not resolve the choice

The user can manually open **“What would help?”** during Stage 4. After the Stage 4 batch ends without a selection, it opens only when the user chooses **What else can I try?** inside the end frame. The five choices below are available in both tiers.

| Option | Confirmed behavior |
| --- | --- |
| Something different | Adjust the current context toward a different direction and present one extra batch of dishes. |
| Something easier | Adjust the current context toward easier options and present one extra batch of dishes. |
| Help me choose | Offer a single best choice using the current context and the dishes skipped in Stage 4. This is not another multi-choice batch. |
| Something familiar | Adjust the current context toward familiar options and present one extra batch of dishes. |
| I’ll do it myself | Open the same manual recipe hub used by “I know what to cook!”. |

Multi-card assisted recovery uses swiping to pass dishes and **“Let's cook it”** to select one. Remove **“Not this one”** from these batches. **“Help me choose”** is the single-card exception: keep **“Not this one”** and **“Let's cook it”**, with no swiping or end frame. Do not introduce a “Maybe” state. The exact ranking and context-adjustment algorithms remain open.

The forward flow uses one chosen assisted recovery route. When a multi-card extra batch ends, stop at its end frame; **Continue** inside that frame opens a brief apology and an **“I’ll do it myself”** action. Rejecting the single best choice from **“Help me choose”** with **“Not this one”** opens the apology directly. Open the manual recipe hub only when the user chooses **“I’ll do it myself”**. Do not automatically restart assisted recovery.

The apology page's Back action restores the multi-card recovery end frame, or the single **“Help me choose”** dish when that was the previous page. From an end frame, swiping right restores the final dish and its actions. Back from any assisted direction returns to **“What would help?”**, where the user can explicitly choose another direction. These returns do not restart forward recovery automatically.

Explicitly committing to a dish from discovery, assisted recovery, or the manual hub leads to the same Full Recipe View and triggers the background profile update described above. Inspecting a recipe preview in the manual hub is not a commitment.

## Full Recipe View and completion

The **Full Recipe View** is sufficient for the current preparation experience. It contains the selected dish's ingredients, recipe steps, and nutrition information.

An explicit **“Done”** button opens a confirmation dialog for the selected dish and explains that confirmation will return the user to the main dashboard. **“Keep viewing recipe”** closes the dialog and keeps the recipe open. **“Confirm & go home”** ends the choosing flow and returns Home. Each dish selection is recorded when the user chooses **“Let's cook it”**. Confirming Done creates no additional selection. Finishing the flow does not confirm that the user cooked or ate the dish.

The current scope does not include a deeper guided cooking mode, timers, spoken steps, live cooking questions and answers, or a post-cook confirmation or rating flow. Do not add these because earlier concepts showed step-by-step cooking screens or a completion state.

## Premium features

### Premium comparison and demo upgrade (27 November 2026)

Show **Try Premium** at the top right throughout the Free app. It opens a **Free vs Premium** page with a direct comparison of shared features and the six Premium additions below, clearly distinguishing included and unavailable features. Back returns to the previous Free page with its position and controls preserved.

Premium costs **£2.99/month** or **£19.99/year**. In the frontend demonstration, **Get Premium** performs no transaction and creates no subscription. It switches to the same local Premium demo account available in Settings and opens the resting Premium Home screen. Preserve the separate Free and Premium selection histories and the existing contextual guide progress. Settings remains available for switching between the demo accounts.

The entry button uses the mascot's Premium chef hat, with its gold stripe, rotated approximately 30 degrees clockwise and a subtle shake or shine to draw attention. Respect reduced-motion preferences.

### Frontend demonstration

Settings on the dashboard lets the user switch between local Free and Premium demo accounts. Use British pounds for whole-recipe estimates. Every new Premium Stage 1 deck begins with the same balancing card. The card labels itself as a demo and illustrates a vegetable dish after several meaty picks. A fixture function supplies the suggestion. Another fixture function returns a fixed variety score. These choices apply to the frontend demonstration. The production recommendation and scoring rules remain open.

### Spice it up

On any dish card, show **“Spice it up”** when the user has picked that dish at least five times in the past seven days and a suggested ingredient swap is available. The user chooses only from the offered swaps. For example, choosing prawn instead of chicken in chicken pad thai opens a preview of the prawn variation. **“Let's cook it”** commits to that variation and opens its full recipe.

### Balance my week

When recent picks suggest that a different meal would balance the week, place one extra **“Balance my week”** card first in the Stage 1 deck. For example, frequent red-meat selections could prompt a vegetable dish. When no balancing suggestion is warranted, Stage 1 starts with its usual batch.

The user can choose **“Let's cook it”**, swipe past the card to the usual recommendations, or tap **“Discover more”** at the bottom of the card. Tapping **“Discover more”** slides the current card to the left. Additional balancing suggestions then fly in from the left one at a time, stacking over the usual recommendations with the first new dish landing last on top. These suggestions aim to balance recent picks and are not restricted to vegetable dishes. The current demo uses vegetable fixtures as an example; this wording refinement does not expand its recipe data. Users can browse back to the original balancing card. Each deck can expand once. With reduced motion enabled, the first new dish appears immediately. The five-card display cap still applies. After the entire deck, including any inserted dishes, ends without a selection, show the Stage 1 end frame; only its **Choose flavours & textures** button advances to Stage 2.

### Side dishes

After the user chooses a main dish, its Full Recipe View offers one or two optional sides. Tapping a side opens its recipe preview. The user can go Back to the suggestions or choose **“Let's cook it”** to open the full side recipe. This choice records the side, its main dish, and the selection time in the background. Pairing history helps refine future side recommendations for that main dish.

If two sides are offered, the user can choose both. Back from the selected side recipe returns through its preview to the main recipe, where the other suggestion is available. Each side requires its own explicit choice. Done opens the shared confirmation from either full recipe. Free keeps the direct full-recipe-to-Done flow.

### Auto weekly plan

**“plan my week!”** is a third meal-choice route on the Premium dashboard. Generate seven days of breakfast, lunch, and dinner using the user's time preferences, meal-specific preferences, Loved food history, and balance across the week. Dishes may repeat. The user can view the generated plan and export the whole week as one PNG saved locally on their phone. The plan is view-only.

### Budget mode

Every Premium dish recommendation shows the estimated cost of the **whole recipe** beside the dish name. The recipe also shows how many servings it makes. Estimates are always visible, including on Stage 1 and Stage 4 cards, balancing dishes, recovery recommendations, side suggestions, and weekly plan entries.

**“Something cheaper”** is a sixth choice under **“What would help?”**. It produces one extra batch of lower-cost dishes that still fit the user's preferences and current context. **“Let's cook it”** selects a dish, and swiping passes it. After the last dish, the end frame's **Continue** button opens the shared apology, where **“I’ll do it myself”** leads to the recipe hub. Back from the apology restores the end frame, which allows swiping right to review the final dish.

### Your cooking stats

From the dashboard, the user opens Settings, taps their profile or account information, and opens **“Your cooking stats”**. Top meals are ranked by the number of times each dish was picked. A variety score reflects the range of distinct dishes and cuisines in those picks. The stats use explicit selections as a proxy for cooking. Previewing a recipe adds no pick, and the flow requires no separate cooking log.

## Principles for future work

- Prioritize the quality and ease of the decision process over the number of recipes displayed.
- Use automatic context, visual cues, and preference feedback to reduce the effort of expressing what the user wants.
- Keep discovery lightweight and give unsuccessful discovery a bounded, useful route into manual choice.
- Balance exploration with personal relevance. Preserve the broader ingredient-aware ambition without making pantry entry a prerequisite for this flow.
- Deliver a complete recipe promptly after selection.
- Distinguish inferred preferences, explicit ratings, and selection history from evidence of actual consumption.

## Userflow reference

The [Free tier diagram](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=52-223) contains the main flow at node `2:603` and recovery at node `18:166`. The [Premium tier diagram](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=51-223) shows where each of the six features joins the shared flow.

The [shared contextual-guide annotation](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=97-420) records guide behavior and links to the relevant stages and Premium features. It sits outside the route diagrams and adds no navigation path.

The [compact-header and card-size annotation](https://www.figma.com/board/y5OIUfZz7tL4bGtCU0CSKq/WhatTheCook-userflow?node-id=104-420) records the exact page titles, discovery progress bars, title-only recovery and hub rules, and consistent responsive card dimensions. Its links point to the existing screen nodes without changing routes.

Both diagram sections should distinguish frontend screens and user actions from background work using text labels and a color legend. Dashed profile-update edges represent asynchronous writes, separate from the screen-navigation path.

The board is a design reference, not evidence of implemented behavior. Keep it and this document aligned when the user confirms further product decisions.

## Decisions still open

- The profile-setup template remains provisional, including which profile inputs to request. This is separate from the confirmed contextual guide above. The Stage 1 behavior for limited history is confirmed; its history threshold and meal-time heuristics remain open.
- Batch counts, the final rating scale, and remaining interface and progression details beyond the confirmed behavior above are not settled.
- Recommendation ranking, context inference and adjustment, interpretation of rating signals, and the mechanics of immediate profile updates remain unspecified.
- The source and meaning of meal-amount or portion signals remain open.
- Recipe sources, validation, attribution, image rights, nutrition sources, and nutrition calculation or presentation details require decisions.
- Dietary needs and allergies, ingredient entry or tracking, and any future pantry-related capabilities are not defined by the current flow.
- Settings, the selection history gallery, and removal of individual choices are confirmed. Production account identity, storage, and other privacy controls remain open.
- The Free and Premium feature split and pricing of £2.99/month or £19.99/year are confirmed. Production billing, other business model decisions, platform, technology stack, AI provider, and the scope of later releases remain open.
- Premium cost estimates, the criteria for suggesting a balancing dish, and the variety-score formula still need calculation rules.

Do not assume that chat, automatic pantry tracking, shopping integrations, or nutrition tracking are required merely because they could support the original concept. Multi-day planning is scoped to the Premium weekly plan. Showing nutrition in a recipe does not establish a nutrition-tracking feature. Update this document as product decisions are explicitly made.
