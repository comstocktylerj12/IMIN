# IMIN design system — decision log

Owner: Tyler · Recorded 2026-12-07 · Artifact version `1796652016-fc95`

### D-001 — Buttons, accent and links
Status: Approved (standing rule)
Rule: Primary buttons are navy (`--primary`). Accent `#0073E6` is for active/selected state only. Links use `--link`.

### D-002 — Toggles use SegControl
Status: Approved (standing rule)
Rule: All toggles use `SegControl`. Details-panel tabs use `SegControl tabs fill iconOnly="auto"`.

### D-003 — Tooltips and avatars
Status: Approved (standing rule)
Rule: Global dark tooltip (`--foreground` background, white text). Avatars are grey except the current user's; names show as "First L.".

### D-004 — Unread indicator and queue headers
Status: Approved (standing rule)
Rule: Unread is a red dot with no number. Queue and table headers have no background.

### D-005 — Kebab menus
Status: Approved (standing rule)
Rule: "More actions" menus use the vertical-dots icon.

### D-006 — Typography and responsive header
Status: Approved (2026-12-07)
Rule: Inter for UI; Bricolage Grotesque for page, section and welcome titles. Type scale 12/13/14/16/20/24/32, weights 400/500/600, sentence-case labels. Below 1200px, the nav folds into a left hamburger drawer.

### D-007 — The running code is the standard
Status: Approved (2026-12-07)
Rule: `tokens.css` + `styles.css` + `shared.jsx` define the standard. `tokens.css` owns all tokens. `_design-system.scss` is generated from `tokens.css` or marked unmaintained; it is never hand-synced.
Related: DS-001–004, DS-011

### D-008 — Retire `components.css`; rebuild the style guide
Status: Approved (2026-12-07)
Rule: Archive `components.css` (a note, not deletion until confirmed). Rebuild `style-guide.html` examples on the real classes and components.
Related: DS-011, DS-024

### D-009 — Icon styles: keep both
Status: Approved (2026-12-07)
Rule: Stroke and filled (MDI) icons are both allowed, with documented rules for when to use each (DESIGN_SYSTEM.md §5a). New icon names use snake_case; existing kebab-case MDI names stay.
Related: DS-022 (changes from "replace" to "document")

### D-010 — Spacing tokens everywhere
Status: Approved (2026-12-07)
Rule: All padding, margins and gaps use `--space-*` tokens, in shared components and screens alike.
Related: DS-005 (scope: all files; Complexity L)

### D-011 — Future-tech spec sections
Status: Approved (2026-12-07)
Rule: Keep the shadcn, Tailwind, OKLCH and dark-mode sections, labelled "Future build — not in the prototype".

### D-012 — Workspace icons
Status: Approved (2026-12-07)
Rule: Each workspace gets a unique icon that is used for nothing else. This is done in the first icon batch.
Related: DS-013

### D-013 — Handoff files
Status: Approved (2026-12-07)
Rule: Archive `handoff_components.jsx` and `handoff_doc.jsx`: out of audit scope, with a note, not deleted.
Related: DS-023

### D-014 — Spec first
Status: Approved (2026-12-07)
Rule: Fix docs and tokens first, then migrate the most-used screens. Devs will rebuild in Angular.

---
## Remediation log
### Batch 1 — 2026-12-07 (authorized by Tyler: "go")
Resolved: DS-006, DS-010, DS-012, DS-014, DS-019, DS-020; DS-013 partly (workspace identities + Term base; action icons `sync`/`route`/`columns`/`layers`/`history`/`grid`/`files` still open).
Also: the search results layout toggle now uses SegControl (part of DS-018).

### D-015 — Dialog sizes and outside click
Status: Approved (2026-12-07)
Rule: Dialog sizes are sm 440 · md 600 · lg 880 · full. Clicking outside closes a dialog only while nothing has been typed in it. Every centered modal uses the shared `Dialog`.

### D-016 — Generic icons keep their main meaning
Status: Approved (2026-12-07)
Rule: Each generic icon keeps one main meaning; other uses get purpose-specific icons.
- `sync`: resume / re-run
- `route`: delegate / route work
- `columns`: board view
- `layers`: all or grouped items
- `history`: past activity / timeline
- `grid`: dashboard / overview
- `files`: several files
- `bulb`: idea / research
New icons: `transversion`, `autonomous`, `split`, `copy`, `sheet`, `layout`. Other replacements use existing icons: `link`, `undo`, `clock`, `archive`, `chart`, `flag`, `phone`, `calendar`, `translate`, `globe`, `database`, `check_circle`, `shield_check`.

### Batch 2 — 2026-12-07 (authorized by Tyler: "continue")
Resolved: DS-013 (remaining action icons); DS-015 for centered modals; DS-008 partly (z-index tokens added, used by Dialog and the toast).
Dialogs migrated (15 shells, 18 dialogs):
- TBModal, plus New term and New glossary
- Info, Team workload, New subscription, Create task
- Code document, Valuable, Remove-valuable confirm
- New language request, Feedback, Transversion
- New request and Start an agent (via ModalShell)
- Attach evidence, Chain of custody, Style guide
Open: side drawers sharing the Dialog's focus handling; the command palette (Labs) still uses its own overlay.

### D-017 — New colour tokens
Status: Approved (2026-12-07)
Rule: Add `--brand-gold`, `--success-foreground`, `--destructive-hover`, `--purple`/`--purple-subtle`, `--seg-track` and `--warning-tint`.

### D-018 — Retire hue-named aliases
Status: Approved (2026-12-07)
Rule: Replace every use with the semantic token, then delete the alias.

### D-019 — Sass is generated
Status: Approved (2026-12-07)
Rule: `_design-system.scss` token variables are generated from `tokens.css` by `ds-audit/sync_scss.py`.

### D-020 — 11px only for badges
Status: Approved (2026-12-07)
Rule: The type scale minimum is 12px, except `--text-2xs` (11/14), which is used only inside badges and counters.

### Batch 3 — 2026-12-07 (authorized by Tyler: "continue")
Resolved:
- DS-002 (192 alias uses replaced; aliases deleted)
- DS-003 (new tokens)
- DS-004 (Sass regenerated: 174 variables, 59 hand-written duplicates removed; shadows and fonts now match)
- DS-001 mostly: 1,175 hex literals now `var(--token)`; 79 alpha concatenations moved to `withAlpha()`

Still literal:
- white (#fff, allowed)
- onboarding.js / onboarding-tours.js (vanilla, uses hex-keyed lookups)
- the archived handoff files
- about 245 palette colours with no token (agent and category hues such as #E1574F, #0E7C9E, #C2410C)

### D-021 — Type migration rounding
Status: Approved (2026-12-07)
Rule: Hand-set sizes round to the nearest scale step:
- 11.5→12, 12.5→13, 13.5→14, 14.5→14
- 15–17→16, 18–21→20, 22–27→24, 28+→32
- Below 12 → 12, except badges and counters, which go to `--text-2xs` 11

### D-022 — Spacing half-steps
Status: Approved (2026-12-07)
Rule: Add spacing tokens for 2, 6, 10, 14 and 20px alongside the 4/8 scale. Other values snap to the nearest step.

### Checkpoint — 2026-12-07
Owner clicks through Batches 1–3 before Batch 4 (type) starts.

### D-023 — Inter everywhere (supersedes the font part of D-006)
Status: Approved (2026-12-07)
Rule: Inter is the only typeface. Titles are set apart by weight 600 and tracking −0.02em: page titles, section and card titles, dialog titles and the welcome line. `--font-display` = `--font-sans`. The Tweaks title-font switcher stays as a preview tool only (Inter is the default; Bricolage Grotesque, Plus Jakarta Sans and Source Serif 4 are alternates).

### D-024 — Bold welcome line
Status: Approved (2026-12-07)
Rule: The dashboard welcome line / hero (`.t-hero`) uses `--weight-bold` 700 with tracking −0.025em. It is the only 700 in the type system.

### Batch 4 — 2026-12-07 (authorized by Tyler: "Batch 4: type scale")
Resolved: DS-007, mostly.
- 1,513 hand-set font sizes in screens now use `var(--text-*)`, rounded per D-021. Badges and counters use `--text-2xs` (11); everything else is at least 12.
- 31 font sizes in styles.css now use tokens.
- 886 font weights moved onto the 400/500/600 tokens (450→400, 550→500, 650/700/800→600). The welcome line stays at 700 (D-024).
- 48 small uppercase, letter-spaced labels changed to sentence case.
Left as is:
- 16 avatar initials and labels inside tight boxes (30px or less), which keep their size so they fit
- sizes above 34px (big numerals)
- onboarding scripts, archived handoff files and the Tweaks host panel

### Batch 5 — 2026-12-07 (authorized by Tyler: "move forward with batch 5")
Resolved: DS-005.
- Added `--space-0-5` 2, `--space-1-5` 6, `--space-2-5` 10, `--space-3-5` 14 and `--space-5` 20.
- 3,618 padding, margin and gap values across 47 files plus styles.css now use `var(--space-*)`, snapped to the nearest step.
- Most common snaps: 9→10 (212), 11→12 (204), 7→8 (149), 18→20 (148), 5→6 (139), 13→14 (125), 3→4 (101), 22→24 (89).
- Page gutters go from 28px to 32px. A few large section paddings moved further: 56/60/72→64 and 80→96.
Left literal: 0, 1px, negative margins, %/vh/auto/calc, and the files left out of the earlier batches.

### Documentation update — 2026-12-07 (authorized by Tyler: "proceed")
Resolved: DS-011, DS-024; D-008, D-011 and D-013 carried out.
- `style-guide.html` was rebuilt as a live guide. It loads styles.css, icons.jsx, shared.jsx, labs.jsx and querybuilder.jsx, and renders the real components: colours read live from tokens, the type and spacing scales, radius/elevation/layers, the icon meanings plus the full icon set, buttons, form controls, SegControl variants, badges, avatars, cards and list rows, the page header, Dialog demos, toast tones, tooltip, navigation and the Query builder.
- The old guide is archived as `ds-audit/style-guide-legacy.html`.
- `DESIGN_SYSTEM.md` is now v2.2, with a "how to read" note and changelog. The Framework, Utility classes and Theming sections are labelled *Future build*.
- `components.css` has a RETIRED header; `ds-audit/ARCHIVE.md` lists the archived files.
Next: a parity check against this baseline.

### Parity check — 2026-12-07
Report: `ds-audit/PARITY-2026-12-07.md`.
- 0 Critical / 0 High open.
- Open Medium: DS-016, DS-017, DS-021, DS-026 (drawers) and DS-027 (spec component sections).
- Decision needed for DS-028: a categorical palette for agent and category colours.

### D-025 — Categorical palette
Status: Approved (2026-12-07, Tyler: "Categorical palette tokens")
Rule: Agent, category, request-type and chart colours use `--cat-{red,orange,amber,green,teal,blue,violet,pink}` with a matching `-subtle` tint. Text in red, amber or green uses the `-fg` variant. Status meaning keeps the status tokens. Slate literals map to `--neutral-*`.

### D-026 — Drawers are Dialogs
Status: Approved (2026-12-07, Tyler: "Drawers on Dialog")
Rule: Side panels use `<Dialog side="right" size={width}>`: full height, `--z-drawer`, lighter scrim, the same focus, Escape and outside-click rules as dialogs. The left navigation menu keeps its own shell.

### D-027 — Header collapses in two stages
Status: Approved (2026-12-07, Tyler: "Icons <1280, nav <1024"; utilities go in the hamburger menu)
Rule: Below 1280px Term base, Help and Feedback leave the bar and the hamburger appears. Below 1024px the main pages leave too. The menu always lists every destination.

### Batch 6 — 2026-12-07
Resolved: DS-026, DS-028.
- Added 8 categorical hues with tints, plus 3 text-safe `-fg` variants (tokens.css; Sass regenerated).
- 110 colour literals now use tokens: exact palette values, 24 near-duplicates snapped to the nearest hue, #C58A1E → `--brand-gold`, and 9 slate values → `--neutral-*`.
- Two missed alpha concatenations in termbase.jsx now use withAlpha.
- 8 side drawers now use `Dialog side="right"`: Task details, Ask AI, Folder details, Collection details, Search preview, Tool details, the language request workspace and LeDrawer. Their own Escape handlers are gone, and focus trap and return now come from Dialog. Old z-index values (200–420) now all use `--z-drawer`.
- Header breakpoints updated per D-027.
Still open: DS-029 (new). Some badges still set red, amber or green palette text on its tint; move them to the `-fg` variants when each screen is touched. About 145 one-off literals remain (illustrations, logo gradient stops, deep accent shades).

### D-028 — Popovers stay on screen
Status: Approved (2026-12-07, Tyler: "The popups need to stay within the screen")
Rule: Every dropdown, menu, popover and hover card stays 8px inside the viewport. A global helper in shared.jsx watches `.pop`, `[role=menu]`, `[role=listbox]` and `[data-keep-in-view]`. It shifts each one sideways first, then caps its size and makes it scroll if it is still too big. It checks again when the window or the popover resizes. New popovers get this automatically if they use `.pop` or a menu/listbox role. Wide menus also set `width: min(Npx, calc(100vw - 16px))`.

### D-029 — One shared Menu
Status: Approved (2026-12-07, Tyler's choices: action and choice menus; built new; full ARIA keyboard; icon, check/radio, groups and separators; descriptions optional)
Rule: Every dropdown of actions or choices uses `Menu` from shared.jsx (DESIGN_SYSTEM.md §4.21). The Workspaces mega-menu, rich popovers (translation version pickers, notifications) and native selects are separate patterns.

### Batch 7 — 2026-12-07
Resolved: DS-017.
- New `Menu` in shared.jsx and `.menu*` styles in styles.css, plus a new `--z-popover` 500 token (above dialogs, drawers and the nav, below toasts).
- 8 menus migrated: account (avatar), LE row options, Request actions and Language tools (`LeMenu` is now a thin adapter), Results options, Flags, Device actions, Transversion "Convert to".
- Gains: every menu now has the full keyboard pattern, focus returns to its button, it flips above near the bottom of the screen, opens above dialogs, and uses consistent danger styling.
- Small behaviour changes:
  - Bulk mode is now a checkbox item and keeps the menu open.
  - The "Viewing as" role tiles are now standard radio items with an icon and description.
- Style guide: new Menu section with three live examples.
Not changed: `RxVersionMenu` (a popover with stars and actions inside), the Tasks workflow `<select>`, and three placeholder "More actions" buttons (profile, topics, entity profile) that don't open anything yet.

### Batch 8 — 2026-12-07 (Tyler: "Spec blocks (DS-027)"; "Give them real menus")
Resolved: DS-027.
- DESIGN_SYSTEM.md now has IMIN prototype standard blocks for §4.1 Buttons, §4.2 Badges (`.badge` / `.st` / `.chip`), §4.3 Forms, §4.4 Cards and §4.5 Tables, each tied to the real classes in styles.css. §4.18 now points to the shared Menu.
- Found while writing them, and fixed: `.btn` had no disabled style. `.btn:disabled` now drops to 45% opacity with a not-allowed cursor.
- Four placeholder ⋮ buttons now open real Menus:
  - Person profile: copy link, watch, add to workspace, export contact card, history
  - Topic: copy link, watch, share, export items, edit lens
  - Subject dossier: copy link, watch, add to package, export PDF, history
  - Task drawer: duplicate, move, watch, delete
- The task drawer's link button now copies the link.
New: DS-030 (Low). Form labels are inline styles in three different colours; add a `.field-label` class.

### D-030 — Field labels
Status: Approved (2026-12-07, Tyler: "Secondary grey")
Rule: Form labels use `.field-label`: 12px, weight 600, `--secondary-foreground`, 8px above the field.

### Batch 9 — 2026-12-07 (Tyler: "Shared components (DS-016)")
Resolved: DS-016, DS-030.
- New in shared.jsx: `StatusPill` (generalised: domain maps, `dot` / `label` variants, `sm`, `ring`), `StatCard` and `DropZone`. Their styles are in styles.css, and they are documented in DESIGN_SYSTEM.md §4.22 and the style guide.
- Stat cards: DevStat, FbStat, DossierStat, MyProfileStat and ProfileStat now render `StatCard`. Clickable ones are real buttons, so they now work from the keyboard. `LeStatCard` stays separate: it's an expanding list card, not a stat.
- Pills: RunStatusPill, RxStatus, TrPill, LabStatusPill, LePill and StatusChip now render `StatusPill`. This also drops two half-pixel font sizes (10.5 and 11.5).
- Drop zones: New request, Feedback, Upload and Transversion now use `DropZone`.
  - Drag highlighting no longer flickers over child elements.
  - The Upload zone is now keyboard-accessible.
  - The old `.fb-drop` styles are removed.
- Labels: `.field-label` added. 43 labels moved onto it, so their 12px labels now share one colour. Labels at other sizes, checkbox rows and visually hidden labels were left as they are.

### D-031 — Loading states
Status: Approved (2026-12-07, Tyler: "Loading states", "Show after 300ms")
Rule: A loading content area holds its space, then shows a content-shaped skeleton once loading passes 300ms. Spinners are for actions only. Screen readers hear "Loading …" through `aria-busy` and a status message. The prototype simulates load time (Tweaks: Off, 0.8s or 2.5s; default 0.8s).

### Batch 10 — 2026-12-07
Resolved: DS-021.
- New in shared.jsx: `usePhase`, `Loading`, `Skel`, `SkeletonText`, `SkeletonRows`, `SkeletonCards`, `SkeletonDoc` and `Spinner`. Styles: `.skel` (sheen, off with reduced motion), `.skel-row`, `.spinner`.
- Applied to:
  - search results (on any query or filter change; the skeleton matches the card, grid or list view)
  - the file viewer (on each new file)
  - the dashboard My tasks card
  - the AI Search answer (now uses the shared skeleton)
  - Donovan and Transversion "thinking" (now a spinner with a status message)
  - Transversion steps and translation-version generation (Spinner replaces `.tv-spin` markup)
- Tweaks: a new "Load time" setting.
- Separately, per Tyler: the dashboard summary line stays on one line (wraps only at 760px and below).

### D-032 — Transversion: translates automatically; the main action is a language request
Status: Approved (2026-12-07, Tyler: "Tools shouldn't need a convert button… the main button should be to create a language request… Translation or QC review")
Rule:
- Transversion has no Convert button. Uploading a file starts the formatted machine translation, and changing From or To translates again.
- The primary action is **Create language request**, available once the machine translation is ready. It opens the request dialog limited to **QC review** (the default: a linguist checks the machine translation is correct) or **Translation** (a linguist translates from scratch).
- A QC request shows the machine translation to check and carries it with the request.
- Formatted, Summary and Plain text remain as a small version switch on the "Machine translation" pane. I added this so those versions weren't lost.
- `SendToTranslatorModal` gains `types` (limit and order the kinds) and `source.mt` / `source.mtTo`.
- Update (Tyler): the request dialog opened from Transversion is titled "Create language request" with a one-line description. The body shows:
  - request type
  - the **file** (name, type, size, and "machine translation attached" for QC)
  - source language and "Into"
  - priority
  - **Requestor notes**
  The large Original and Machine translation text blocks are gone, though the machine translation still goes with a QC request.
- Update (Tyler): in Transversion, the Original and Machine translation panes each have a collapse button in their header. A collapsed pane becomes a side rail you can click to expand it. Opening Ask Donovan collapses the Original pane; closing Donovan restores it to how it was. A new file resets both panes to open.
- Update (Tyler): Transversion makes the Formatted, Summary and Plain text versions in one pass, so switching between them is instant with no loader. The version switch now sits at the left of the pane header, followed by the target-language badge; the "Machine translation" heading is removed (screen readers still get the name). The Summary tab shows key points, people and organisations, and amounts and dates. The Plain text tab shows the translation as continuous text without the page layout.

### D-033 — Popover for quick actions inside dialogs
Status: Approved (2026-12-07). Tyler asked whether a dialog on a dialog is poor UX. Yes, for quick actions, so Share is a popover instead.
Rule: Quick, few-field actions tied to a button use `Popover` (non-modal, anchored, Escape and outside click close it). Full forms with their own submit stay `Dialog`s. See DESIGN_SYSTEM.md §4.23.

### Transversion: audio/video, Share, header — 2026-12-07 (Tyler's choices: keep actions in header; player + transcript; QC, Transcription, Translation)
- Audio (MP3, WAV, M4A, OGG, AAC, FLAC) and video (MP4, MOV, WEBM, MKV, AVI) are accepted, up to 500 MB.
- The Original pane shows a player (the real file, or a simulated bar for the sample) and the timestamped transcript in the source language. The playing line is highlighted, and clicking a line jumps there.
- The Formatted tab shows the translated transcript with speakers and timestamps. Summary and Plain text work as for documents. There is a new sample phone call.
- Language requests for media offer QC review (machine transcript and translation, the default), Transcription and Translation.
- Header actions, all in one row: Ask Donovan, Share, Export PDF, and Create language request (primary). Create language request moved up from the toolbar row.
- Share is a popover: people, what to include (original, machine translation, summary), an optional note, Copy link, and Share.
- The dashboard Requests Queue now lists the language requests you create (New request, search results, Transversion), newest first, then the existing requests. Language requests show as "Unassigned" until a linguist picks them up.
- Update (Tyler, D-027): below 1280px, Apps also moves into the hamburger menu, and the top bar's Ask Donovan becomes an icon-only button (its name stays for screen readers). Inside Transversion it keeps its label.

### Parity check #2 — 2026-12-08 (Tyler: "Re-run parity check")
Report: `ds-audit/PARITY-2026-12-08.md`.
- No Critical, High or Medium findings are open.
- Inventory: 85% in the guide, 73% with spec blocks.
- Colours equal to a token: 0. Type: 97%. Spacing: ~99%. Behavioral: 100% of 97 checks.
- Fixed in this pass: an unnamed trash icon button in agents_run.jsx.
- New Low findings: DS-031 to DS-035.

### Batch 11 — 2026-12-08 (Tyler: "proceed")
Resolved: DS-031, DS-032. Inventory is now 26/26 in the live guide and 26/26 with prototype spec blocks.
- New `EmptyState` in shared.jsx (`md` and `sm` sizes, `role="status"`) with `.empty*` styles. Six empty states now use it: search results, search categories, work queues, the dashboard task card, translation queue groups and the LE archive. About 20 older inline ones remain; move them when each screen is touched.
- Style guide: new sections for Tables & queue rows, Empty states and Settings rows. The Navigation note now mentions Apps and the icon-only Ask Donovan below 1280px.
- DESIGN_SYSTEM.md: new prototype blocks for:
  - §4.2a Avatars, §4.8 Page Header, §4.11 Empty States, §4.13 Tabs, §4.16 work queues, §4.19 Switch, §5.4 Settings rows
  - pointers in §4.6 (StatCard) and §4.15 (ScopeTabs and LeSeg are look-alikes, see DS-018)
- §4.21–4.23 moved back under §4, before §5 Layout Patterns, and put in order.

### D-034 — One button size
Status: Approved (2026-12-08, Tyler: "default button size for just about all buttons should be 32px height, 14px font, padding 0 12px"; exceptions: "Only icon buttons in dense rows")
Rule: Every button uses the default size: 32px tall, 14px text, `padding: 0 12px`. `.btn-sm` (26px) is only for icon-only buttons inside dense rows.
Change:
- 183 text buttons and 35 icon buttons (dialog closes, panel headers, toolbars) moved from 26px to 32px. 24 icon buttons in dense rows stay small.
- Three inline `height:26` overrides and one `height:30` override were removed.
Also (Tyler): on the dashboard Requests Queue, "View all" now sits to the right of "New request" and uses the same `arrow_right` icon as "Open Explore" and "Manage".
