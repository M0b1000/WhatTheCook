# WhatTheCook Frontend Design Decisions

Date: 12 November 2026

Status: Working design baseline for the first frontend implementation

Tracking: [Issue 1](https://github.com/M0b1000/WhatTheCook/issues/1)

WhatTheCook should help an exhausted person choose dinner and start cooking with as little effort as possible. Build a focused, playful decision flow in warm dark mode, with one prominent next action at each stage. The interface should feel like a helpful companion rather than a recipe catalogue.

This document gives implementation agents concrete design defaults. It does not indicate that any frontend functionality exists, select a technology stack, or define the entire product MVP.

## 1. Authority and decision status

Read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) first for the product purpose and boundaries. Apply the following distinctions when implementing this design:

| Status | What it covers | How to use it |
| --- | --- | --- |
| User direction | A witty, empathetic personality; rich warm dark mode; energetic yellow or orange with charcoal or midnight backgrounds; coral or lime accents; chunky friendly headings; quick choices and swipe discovery; useful exploration; expressive food illustrations and small celebrations. | Preserve these requirements. |
| Working design decisions | The exact tokens, tomato mascot, responsive web layout, screen sequence, default selections, interaction rules, and component behavior specified below. | Use these as the implementation baseline. They are decisions made for this document, not previously confirmed product requirements. |
| Open product decisions | Recipe sources, ranking behavior, dietary handling, accounts, long-term persistence, platform expansion, and other items in section 12. | Keep dependent features separate. Do not silently invent a production policy. |

Explicit subsequent user decisions take precedence. For implementation details, follow this document over incidental details in generated images or their prompts. Record material changes here so future agents do not have to infer the intended behavior from screenshots.

## 2. Visual references

The four generated images establish the visual direction:

| Reference | What it establishes |
| --- | --- |
| [Dinner kickoff](output/design-snapshots/2026-11-12/01-dinner-kickoff.png) | Desktop composition, wordmark, warm charcoal surfaces, yellow primary actions, large rounded headings, and mood selection. |
| [Fridge ingredients](output/design-snapshots/2026-11-12/02-fridge-ingredients.png) | Manual ingredient entry, removable chips, optional suggestions, and expressive illustration. |
| [Swipe discovery](output/design-snapshots/2026-11-12/03-swipe-discovery.png) | One prominent recipe, appetizing photography, concise reasons to choose it, and equivalent swipe and button actions. |
| [Cooking mode](output/design-snapshots/2026-11-12/04-cooking-mode.png) | A clear current step, precise instructions, progress, and a restrained celebration. |

[Generation prompts](output/design-snapshots/2026-11-12/generation-prompts.txt) provide additional art direction. The desktop reference is 1536 × 1024 pixels; the portrait references are 1024 × 1536 pixels. These are concept image dimensions, not browser viewport requirements.

Do not turn the screenshots into full-screen image interfaces. Build real text, controls, layout, and states. Source or create separate illustration and food assets. Treat the images as references rather than an asset library with separable production elements.

### Deliberate differences from the snapshots

- Use “What's your dinner mood?” instead of “What's your cooking mood?” and describe cooking intent rather than treating all three choices as an energy scale.
- Use “Simple prep. Very little effort.” for the lowest-effort mood; a preference for less cleanup does not guarantee a one-pan recipe.
- Use “No rush” instead of “45+ min” so the third time choice has an unambiguous meaning.
- Standardize the optional ingredient stage as part of the first step, rather than changing the overall progress labels between screens.
- Open a recipe overview before guided cooking. The illustrated cooking screen shows a sample second step; a real cooking session starts at step 1.
- Omit the settings cog until there are meaningful, scoped settings behind it.
- Reduce illustration and heading size on small screens. Preserve readable content and allow scrolling rather than squeezing an entire concept image into one viewport.
- Use flat fills. Slight texture or shading introduced by image generation is not a requirement for gradients or decorative effects.

## 3. Experience and scope

The working implementation target is a responsive web interface that works well with touch, mouse, and keyboard. This does not decide whether native applications will be built later.

Support this journey:

1. Choose a dinner mood and available time.
2. Optionally enter ingredients already available.
3. Consider one relevant meal at a time, with an easy way to try another or refine the request.
4. Review the selected recipe and required ingredients.
5. Start guided preparation and move through the steps.
6. Finish with a short, encouraging completion state.

The default route is kickoff, discovery, recipe overview, cooking, and completion. Ingredient entry branches from kickoff and rejoins discovery. It must not become a mandatory onboarding form.

Do not expand this baseline into chat, weekly planning, shopping integrations, automatic pantry inventory, calorie tracking, social feeds, streaks, subscriptions, or mandatory account creation. These are not required to demonstrate the core experience.

## 4. Visual system

### Color

Use semantic tokens so changes remain consistent across all screens.

| Token | Value | Use |
| --- | --- | --- |
| Background | `#1B1C20` | Main warm charcoal canvas. |
| Surface | `#27282D` | Cards, form fields, and raised content regions. |
| Surface hover | `#323339` | Hover treatment for dark interactive surfaces. |
| Decorative border | `#48494E` | Quiet card boundaries and separators. Do not rely on this alone to identify a control. |
| Control border | `#85858A` | Visible input and secondary-button outlines. |
| Primary text | `#FFF6DF` | Headings, body copy, and important icons. |
| Secondary text | `#B9B7AD` | Supporting copy and metadata. |
| Primary action | `#FFDA69` | Main buttons and selected mood options. |
| Primary action hover | `#FFE38D` | Hover state for the main button. |
| Text on accents | `#1B1C20` | Text and icons on yellow, coral, cream, or lime fills. |
| Coral | `#FF7969` | Personality, optional novelty hints, and clearly labelled errors. |
| Lime | `#CCEB83` | Confirmation and positive status. |
| Focus | `#FFDA69` | Focus outline with a dark offset gap. |

Yellow should communicate the main action or current selection, not fill every component. Use coral and lime sparingly. The screen should remain predominantly charcoal and cream.

Dark mode is the initial theme. A light theme and theme switch are outside this baseline. Avoid glass effects, neon glow, large shadows, and decorative gradients.

### Typography

Use Fredoka at weight 600 for display headings and the wordmark, with weight 700 reserved for short emphasis. Use Inter at weights 400, 500, and 600 for body text, controls, and metadata. These are working font selections; confirm availability and licensing before bundling the font files. Use a readable system sans-serif fallback while fonts load.

| Role | Narrow screens | Wide screens | Guidance |
| --- | --- | --- | --- |
| Main heading | 36–40 px | 48–56 px | Line height around 1.08–1.15; allow natural wrapping. |
| Section heading | 24–28 px | 28–32 px | Keep the hierarchy clear without making every label a headline. |
| Recipe or step title | 28–32 px | 32–36 px | Keep essential instructions below the title visible. |
| Body and inputs | 16 px | 16–18 px | Line height around 1.5. |
| Cooking instructions | 18 px | 20 px | Prefer clarity and short paragraphs. |
| Supporting metadata | 14 px | 14–16 px | Do not put essential instructions in small text. |
| Buttons | 16–18 px | 18 px | Use the body family at weight 600. |

Use sentence case. Uppercase is reserved for short eyebrows or status labels. Do not hard-code the line breaks shown in the images if they cause awkward wrapping at other widths.

### Spacing and shape

Use a spacing scale of 4, 8, 12, 16, 24, 32, 48, and 64 pixels. Use 16–24 pixels inside compact controls and cards, and 24–32 pixels between substantial sections.

Cards use a 20-pixel radius; buttons and fields use a 16-pixel radius; chips use a pill radius. Normal icons are 20–24 pixels with a consistent approximately 2-pixel stroke. Use a minimum 44 × 44-pixel interactive area even when the visible icon is smaller. Primary buttons are normally 52–56 pixels tall and may grow when labels wrap.

### Illustration and photography

The recurring character is a coral-orange tomato with a green tuft, charcoal outlines, and a warm, expressive face. The mascot supports the task: tired at kickoff, curious at ingredient entry, encouraging during cooking. Keep it empathetic rather than sarcastic toward the user.

Use simple vector-style illustrations for mood choices and instructional decoration. Use appetizing food photography for recipe discovery, with the food as the primary subject and warm, natural lighting. Images must correspond to the recipe; an attractive generic dish must not imply different ingredients or a different result.

Keep illustrations visually secondary to controls and instructions. Use reserved image dimensions to prevent layout shifts. If an image fails, show a deliberate food illustration or neutral placeholder while keeping the recipe usable.

## 5. Responsive layout

| Width | Layout decision |
| --- | --- |
| Below 640 px | Use one column, 16-pixel side gutters, vertically stacked mood cards, and wrapping chips. Place compact illustrations below or alongside headings only when space permits. |
| 640–1023 px | Use 24-pixel side gutters. Keep task content in one readable central column; allow a hero illustration beside its text when neither becomes cramped. |
| 1024 px and above | Use a centered content area up to 1160 pixels wide with at least 32-pixel outer gutters. Place the kickoff hero beside its illustration and the three mood choices in one row. |

Discovery remains a single featured meal on desktop. Do not convert the extra space into a recipe grid. Keep the discovery card around 480–560 pixels wide. Keep recipe and cooking reading columns around 640–720 pixels wide; a desktop ingredient summary may sit beside them without interrupting reading order.

The top bar contains the wordmark and a contextual back action where needed. Use a simple three-stage progress indicator: “Your mood”, “Find dinner”, and “Get cooking”. Ingredient entry belongs to “Your mood”; recipe overview and active cooking belong to “Get cooking”. On narrow screens, the indicator may become a compact current-stage label with textual progress.

Do not use a persistent bottom tab bar for this short journey. A primary action may stick to the bottom of its task panel if enough space remains, with safe-area padding and content padding below it. On short viewports or when the keyboard opens, prefer a normal document-flow action to one that hides fields or instructions. Permit vertical scrolling.

## 6. Screen behavior

### Dinner kickoff

Use the headline “Long day. Short recipe.” and supporting copy “Tell us what kind of cooking you're up for. We'll take it from here.”

The “What's your dinner mood?” control is a single-choice group:

| Choice | Supporting copy | Intended meaning |
| --- | --- | --- |
| Bare minimum | “Simple prep. Very little effort.” | Favor simple preparation, few active steps, and little cleanup. |
| A little adventure | “Familiar, with a twist.” | Favor an approachable variation while respecting available time and other constraints. |
| Let's cook | “I've got some energy.” | Permit more involved preparation while respecting the selected time. |

The time group contains “15 min”, “30 min”, and “No rush”. The first two express maximum total elapsed preparation and cooking time. “No rush” supplies no time cap; it does not mean a minimum of 45 minutes. Do not present unknown recipe duration as meeting a cap.

The working defaults are “Bare minimum” and “30 min”, both visibly selected and editable. Selected cards use an accent fill and a check indicator. Changing a selection does not immediately navigate or issue a new discovery request.

“Find my dinner” submits the current choices and opens discovery. “Use what's in my fridge” opens ingredient entry and preserves the choices. If ingredients have already been entered during this journey, show a small ingredient count and use “Edit my ingredients” for that secondary action.

Kickoff submission preserves the last explicit choice about using ingredients; that choice starts off. A saved draft alone does not enable ingredient matching. If the user previously continued without ingredients, show the count as saved but not used, and keep excluding the draft until they submit it from ingredient entry.

### Optional ingredient entry

Use “Fridge confessions.” and “What's hanging around? A few ingredients is plenty.” Keep the form label “I've got…” visible above the entry field; its placeholder is “Add an ingredient”.

The input adds one ingredient through Enter or an explicit add button. Trim surrounding whitespace, reject empty entries without adding a chip, and prevent duplicates that differ only in letter case. Preserve understandable user spelling. Put any future ingredient normalization behind the form rather than silently changing the user's meaning.

Added ingredients appear as removable chips. Every removal control has a specific accessible label, such as “Remove tomatoes”. Ingredient suggestions such as olive oil, salt, and pepper are initially unselected and become available ingredients only after the user adds them. Do not infer pantry staples.

“Find my dinner” submits the entered ingredients with the existing mood and time. Zero ingredients is allowed. When the list is empty, show “Skip this step”. When it contains entries, use “Continue without ingredients” for the bypass action; it excludes those entries from this search while preserving the draft for a return visit. Explain that distinction beside the bypass action if needed.

Submitting a nonempty list explicitly enables those ingredients for discovery. Submitting an empty list or taking either bypass action disables ingredient matching while retaining any saved draft.

Back returns to kickoff with the ingredient draft and previous choices intact. This is manual input for the current journey, not a claim of automatic inventory tracking.

### Meal discovery

Use “Tonight's strong contender.” above a single prominent card. Show the recipe name, image, total time, servings, and a brief reason it fits the request. Display “Low effort. Big comfort.” only when appropriate to the selected mood and returned recipe.

Ingredient explanations must be derived from ingredients the user included in this search. Omit “Uses your…” when no ingredients were submitted. Separate available ingredients, additional ingredients needed, and optional variations. “Tiny twist: add smoked paprika” is an example of an optional variation, not evidence the ingredient is already available.

“Try another” skips the current candidate. “Cook this” selects it and opens the recipe overview. A deliberate left swipe is equivalent to “Try another”; a deliberate right swipe is equivalent to “Cook this”. Buttons are always available. A vertical scroll or incomplete drag must not trigger a choice. Do not display a swipe stack suggesting further recipes if there are no further candidates.

Retain skipped candidates for the current search so they do not immediately repeat. Offer a lightweight “Undo” action after a skip. After three consecutive skips, reveal a non-blocking “Want to tweak the brief?” prompt with “Change preferences”; keep the existing actions available. Changing preferences returns to kickoff with prior selections intact and starts a fresh candidate sequence only when resubmitted.

Do not invent match percentages, claims about learned preferences, or algorithmic explanations. Show only reasons supported by actual recipe and request data.

### Recipe overview

This is a working addition to make the illustrated flow usable. “Cook this” must not jump directly into a cooking instruction before the user can inspect the meal.

Show the title, image when available, total duration, servings, complete ingredient quantities and units, available-versus-needed ingredients where known, and the ordered recipe steps. Keep the primary action “Start cooking”. It opens step 1. Do not add adjustable serving controls until ingredient scaling is supported correctly.

Manual entry records ingredient names without quantities. Label matches “You listed” and unmatched requirements “Also needed”; show the required recipe quantities in both groups. A name match does not establish that the user has enough, so do not mark a requirement fully satisfied or claim that all ingredients are covered.

Back returns to the same discovery candidate. A selected-meal confirmation may appear here, but the user can still change their mind. Recipe attribution belongs here when required by the chosen source.

### Guided cooking

Use “Dinner is happening.” as an encouraging introduction, then give visual priority to the recipe name, “Step n of N”, current instruction, and “Next step”. Show an illustration only when it adds useful context or leaves enough space for the text.

All quantities, units, temperatures, and timing come from the chosen recipe. The screenshot's pasta quantities, 25-minute badge, four-step count, and 12-minute simmer are demonstration content, not a validated production recipe. Do not infer missing steps from the image.

Provide “Previous step” after the first step. “View full recipe” opens the recipe overview with a clear “Resume cooking” action that restores the current step. The cooking back action also returns to the overview without losing progress. Do not reset the step counter because the overview was opened.

The last step uses “Finish cooking”. Completion shows “Dinner, done.” and a short encouraging line, with “Back to recipe” and “Find another meal”. Starting another meal clears the selected recipe, candidate history, and cooking progress, while preserving mood, time, and the ingredient draft for review. Do not automatically deduct ingredients from an inventory.

An “Up next” time hint is descriptive text, not a running timer. A functional timer requires a separate decision about controls, lifecycle, and notifications.

## 7. Shared components and state

Build reusable components for the app header, journey progress, single-choice cards, time choices, ingredient input and chips, primary and secondary actions, recipe card, recipe overview, cooking-step panel, and status messages. Keep repeated colors, spacing, type, and focus behavior in shared tokens rather than per-screen values.

The interface needs a current mood, time cap or no-cap value, ingredient draft, whether ingredients apply to the current request, submitted request, current candidate and skipped candidates, selected recipe, and current cooking step. Keep draft edits separate from the submitted request so visible discovery results cannot silently stop matching their explanatory text.

For the initial implementation, preserve this journey through navigation and refresh in the same browser tab using session-scoped storage where available. No account, cross-device continuity, or durable pantry history is implied. If storage is unavailable, continue in memory. Validate restored data against the current recipe; if the recipe or step no longer exists, return to the overview or discovery with a clear explanation instead of showing a wrong step. Storage mechanics may change when persistence requirements are decided.

Use stable recipe identity to preserve selection and progress. Rapid repeated requests must not produce duplicate advances, and stale discovery responses must not overwrite a newer submitted request. Back navigation restores the appropriate previous state rather than restarting the journey.

## 8. Loading and recovery states

| Situation | Required behavior and example copy |
| --- | --- |
| Initial ingredient list is empty | Keep the field usable and permit skipping. Do not prefill the example pasta, tomatoes, and garlic as user-owned ingredients. |
| Discovery is loading | Keep the page structure stable, mark the action as busy, and announce “Finding your dinner…” or “Interrogating the fridge…” when ingredients were supplied. Preserve a way to return to the brief. Do not show fake progress or a fabricated delay. |
| Discovery request fails | Explain the failure plainly: “We couldn't load dinner ideas. Your choices are still here.” Offer “Try again” and “Change preferences”. Retain the submitted inputs. |
| No suitable recipes | Say “No dinner ideas fit this brief yet.” Offer explicit edits to time, mood, or ingredients. Do not silently loosen constraints. |
| Candidate set is exhausted | Say “That's this batch. Want to tweak the brief?” Offer preference changes and review of skipped candidates. Offer another batch only if the data source supports it. |
| Recipe details cannot load | Keep the selected title where possible, explain that the recipe is unavailable, and offer retry or return to discovery. Do not enable cooking without complete instructions. |
| Food image is missing | Use a stable fallback image region. Do not block the recipe or invent a description of the missing image. |
| Ingredient entry is duplicated | Keep one chip and announce “Already added.” Keep focus in the entry field. |
| Navigation returns to an earlier screen | Restore selections, draft ingredients, the candidate, or the cooking step as appropriate. Do not silently discard progress. |

Humor may accompany routine progress and success. Errors and essential instructions must remain literal, specific, and recoverable. Avoid guilt, jokes about allergies, or copy that mocks the user's budget, energy, skills, or food choices.

## 9. Accessibility and motion

The following are implementation targets, not a claim of an audited accessibility certification:

- Use semantic headings, labelled fields, buttons for actions, links for navigation, and radio-style semantics for single-choice groups. Each screen has a clear main heading.
- Provide all functionality through keyboard and pointer controls. Swiping is optional. Keep standard keyboard behavior for form controls and avoid global arrow-key shortcuts that interfere with text entry or scrolling.
- Make body text contrast at least 4.5:1. Target at least 3:1 for large display text, meaningful control boundaries, and focus indicators. Verify rendered combinations, including hover, errors, disabled states, and selected states.
- Combine color with text, icons, or selection marks. A coral error or lime confirmation must still be understandable without color perception.
- Provide visible focus with a 2-pixel outline and a 2-pixel offset. On light accent controls, keep a dark separation so the outline remains distinct.
- Maintain at least 44 × 44-pixel hit areas. Let layouts reflow at 320 CSS pixels wide and with enlarged text without losing content or introducing page-level horizontal scrolling.
- Move focus to the main heading after route changes. After advancing a recipe, move focus to or announce the new step. After removing an ingredient, place focus predictably on the next chip or entry field.
- Announce loading, validation, result changes, and failures without repeatedly reading decorative copy. Mark decorative mascot artwork as decorative; use useful alternative text for informative recipe images.
- Respect reduced-motion preferences. Use immediate state changes or gentle fades when reduced motion is enabled; remove card throws, bouncing, and confetti.

Ordinary hover and selection transitions should last about 150–200 milliseconds. Card transitions should last about 180–240 milliseconds. A small confirmation flourish may last up to 600 milliseconds once per selection, and must never delay the next action. Avoid looping mascot animation during cooking.

## 10. Copy rules

Write as an encouraging cooking companion. Humor belongs in headings, optional supporting lines, and low-stakes status messages. Controls should remain easy to predict: “Find my dinner”, “Try another”, “Cook this”, “Start cooking”, and “Next step”.

Use complete, clear sentences in instructions and error messages. Prefer familiar kitchen language. Preserve exact quantities and units, and never replace a precise instruction with a joke. Do not describe a meal as fast, easy, one-pot, ingredient-matched, or suitable for a dietary need unless recipe data supports that claim.

Keep personality concentrated. A witty heading does not require a joke in every label, chip, and button below it. Let the interface feel calm enough to use after a long day.

## 11. Implementation acceptance criteria

The first frontend implementation should satisfy these observable checks:

1. A new user can reach a recipe from the visibly selected default mood and time without entering ingredients or creating an account.
2. The optional ingredient route preserves mood and time; added chips can be removed; suggestions are never treated as available before being added.
3. Time caps and ingredient explanations correspond to the submitted request. Unknown duration and missing ingredients are represented honestly.
4. Discovery presents one candidate at a time. Buttons provide all swipe functionality, undo restores the last skipped candidate, and repeated skips expose refinement.
5. Recipe selection opens a complete overview. Starting cooking begins at step 1, and opening the overview during cooking preserves the current step.
6. Loading, request failure, no results, exhausted candidates, missing images, unavailable recipe details, and completion have intentional states with usable recovery actions.
7. Navigation and same-tab refresh preserve valid journey state. Duplicate actions and stale responses do not skip multiple candidates or replace newer results.
8. Review representative layouts at 320, 390, 768, and 1440 CSS pixels wide, including a short viewport and an open mobile keyboard. Text and controls remain readable, with vertical scrolling when needed.
9. Verify keyboard completion of the journey, focus placement, labelled ingredient removal, status announcements, contrast, enlarged text, and reduced motion.
10. Compare the result with the reference images for palette, typographic hierarchy, warmth, mascot style, recipe emphasis, and action hierarchy. Apply the documented functional differences rather than copying image artifacts.

Use appropriate behavior checks and visual review once implementation exists. This documentation change itself does not require a frontend framework, a runnable application, or speculative test scaffolding.

## 12. Open product decisions and implementation boundaries

| Decision still open | Boundary for the implementing agent |
| --- | --- |
| Framework, routing, styling tools, and hosting | Choose these in a separate implementation decision based on repository constraints. This document defines appearance and behavior, not dependencies. |
| Recipe source, attribution, validation, and image rights | Use clearly identified fixture content for an initial prototype. Resolve source and usage requirements before presenting recipes as production content. |
| Recommendation and refinement algorithm | Preserve the stated mood, time, and ingredient inputs. Do not claim personalization or learning beyond what the implementation supports. |
| Dietary preferences, allergies, and cross-contact information | Do not infer restrictions or claim allergy safety from ingredients or photographs. The input, validation, and communication policy must be decided before offering dietary guarantees or filtering. |
| Ingredient matching and normalization | Keep manual entry and transparent matching. Synonyms, quantities on hand, substitutions, and automatic pantry tracking require explicit support. |
| Accounts, saved favorites, durable history, and privacy controls | Keep the initial flow usable without an account. Session continuity is the working default, not a commitment to long-term storage. |
| Timers, audio guidance, notifications, and keeping the screen awake | Do not imply these are functional because an illustration or time hint appears. Scope them separately. |
| Native mobile applications and additional themes | Treat responsive web and warm dark mode as the current working defaults. |

Continue with independent UI work while these decisions remain open. Surface a focused question when an unresolved decision becomes necessary for real behavior; do not hide uncertainty behind invented data or expand the product silently.

When a product decision is explicitly agreed, update the relevant section here and update PROJECT_CONTEXT.md if the decision changes its listed open questions. Keep the visual references available alongside this document.
