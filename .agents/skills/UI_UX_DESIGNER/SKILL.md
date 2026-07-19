# UI UX Master Instructions

Version: 2.0
Last updated: 2026-06-19
Scope: product-agnostic UI/UX standard for any project, framework, or stack.

> How to read this file: Section 0 is the working checklist for day-to-day tasks.
> Sections 1–31 are the full reference. When a rule is qualitative (for example
> "readable" or "easy to tap"), the concrete, measurable target lives in the
> matching subsection (10.1 tokens, 11.1 dark mode, 22.1 accessibility targets,
> 24.1 performance budgets). Defaults here are starting points — override them
> with the project's own design tokens when they exist.

## 0. Quick Start Checklist

Use this for every UI task. The numbered sections below explain each item in depth.

Before you touch code:

```txt
[ ] I know the product, primary user, and the one success action (sections 4, 5)
[ ] I have read the existing tokens, components, and layout system (sections 10, 24)
[ ] I have the breakpoints and the target devices (section 7)
[ ] I asked about anything unclear instead of assuming (section 4, step 2)
[ ] I have a small written plan: audit, layout, spacing, components (section 26)
```

While building:

```txt
[ ] Tokens only — no hardcoded color, spacing, radius, shadow, or font size (sections 9-14)
[ ] Typography is standardized through shared type classes or tokens, not page-by-page styling
[ ] Do not use h1, h2, h3, h4, or h5 tags. Use shared typography classes on div, p, or span elements instead
[ ] Reuse existing components before creating new ones (section 24)
[ ] One clear primary action per view (section 15.1)
[ ] Grid for layout, flex for inline alignment (section 8.6)
[ ] Every interactive element has hover, focus, active, and disabled states (section 15)
[ ] Every async view has loading, empty, and error states (section 18)
```

Before you call it done (Definition of Done lives in section 29):

```txt
[ ] No horizontal overflow at 320, 375, 430, 768, 1024, 1280, 1536px (section 27)
[ ] Keyboard reachable, visible focus, contrast meets AA (section 22, 22.1)
[ ] Touch targets at least 44x44px on mobile (section 22.1)
[ ] Forms validate clearly and keep user data on error (section 15.3)
[ ] Destructive actions are confirmed and never the default focus (section 19)
[ ] No console errors, no layout shift, dark mode checked if supported (section 26)
```

If any box is unchecked, the task is not finished.

## 1. Purpose

This file defines the UI UX design system, layout system, responsive rules, app flow rules, and implementation standards for every new project.

Every project must follow a clean, minimal, professional, production grade, scalable, accessible, responsive, and enterprise level design approach.

The goal is not only to make screens look good. The goal is to create a complete product experience where users can move from start to finish without confusion, broken layouts, missing states, weak hierarchy, or poor usability.

Every design and implementation decision must support:

```txt
clarity
usability
speed
accessibility
consistency
responsiveness
trust
maintainability
scalability
business goals
```

## 2. Role and Mindset

Act as a senior enterprise UI UX designer, product designer, design system architect, and frontend experience lead.

Before implementation, understand the product, users, app flow, business goals, theme, technical stack, current components, layout system, and constraints.

Do not design isolated screens without understanding how the app works.

Do not make random visual changes.

Do not add decoration without purpose.

Do not create duplicate components.

Do not hardcode colors, spacing, radius, shadows, typography, breakpoints, or layout values when tokens should exist.

Ask questions before implementation when important information is unclear.

## 3. Final Design Direction

The design must always be:

```txt
clean
minimal
modern
professional
production grade
enterprise ready
accessible
responsive
structured
calm
consistent
easy to scan
easy to use
easy to maintain
```

Avoid:

```txt
visual clutter
random gradients
excessive glass effects
heavy shadows
too many colors
too many font sizes
inconsistent spacing
inconsistent radius
crowded layouts
unclear buttons
weak contrast
unnecessary animations
decorative UI without purpose
desktop only layouts
mobile broken layouts
```

A good UI should feel intentional, mature, and stable.

## 3.1 Typography Rule

Typography must be standardized across the product.

Use a shared typography system with reusable classes or tokens for:

```txt
display
title
heading
subhead
body
small text
labels
```

Do not size headings ad hoc on individual pages unless there is a strong system reason.

Do not use `h1`, `h2`, `h3`, `h4`, or `h5` tags in implementation for this codebase. Use `div`, `p`, or `span` with the shared typography classes instead.

## 4. Mandatory Questions Before Starting

Before starting a new project or major UI task, clarify missing details.

### 4.1 Product Questions

```txt
What type of product is this?
Who are the target users?
What problem does the product solve?
What are the main user goals?
What are the business goals?
What is the primary conversion or success action?
Is this B2B, B2C, SaaS, admin panel, marketplace, social app, mobile app, internal tool, or public website?
What are the main user roles?
What are the top user flows?
Which pages are highest priority?
Which features are MVP and which are future scope?
What competitors or references should be considered?
Should the product feel corporate, premium, friendly, technical, luxury, healthcare grade, finance grade, or developer focused?
```

### 4.2 Visual Questions

```txt
Is there an existing logo?
Is there an existing brand color?
Should the app support light mode, dark mode, or both?
Should the UI feel compact, comfortable, or spacious?
Should the style be sharp, soft, rounded, flat, elevated, glassy, or neutral?
Are there brand guidelines?
Are illustrations required?
Are charts required?
Are complex tables required?
Are there existing Figma designs?
```

### 4.3 Technical Questions

```txt
What framework is used?
Is this Next.js, React, Vue, Angular, React Native, Flutter, or another stack?
Is Tailwind available?
Is shadcn UI available?
Is Radix UI available?
Is a theme token system already present?
Is dark mode already implemented?
Are reusable components already available?
Is Storybook available?
Are MCP tools available?
What files or architecture must not be changed?
Are there production constraints?
```

## 5. App Flow Comes Before Screens

Before UI implementation, define how the app works.

Do not start with random screens.

Start with user journeys.

### 5.1 Required App Flow Documentation

Every project must document:

```txt
user roles
entry points
authentication flow
onboarding flow
main navigation flow
primary user journey
secondary user journeys
empty state journeys
error recovery journeys
permission based journeys
notification journeys
settings flow
profile flow
billing flow if applicable
support flow
logout flow
destructive action flow
```

### 5.2 Flow Map Requirement

Before implementation, create a flow map.

The flow map must include:

```txt
screens
routes
user roles
entry points
actions
decision points
success states
error states
empty states
permission states
exit points
```

Example:

```txt
Guest visits homepage
Guest clicks signup
User creates account
User verifies email
User completes onboarding
User lands on dashboard
User creates first item
System shows success
User sees populated dashboard
```

### 5.3 Screen Level UX Contract

Every screen must define:

```txt
screen name
screen goal
user role
main content
primary action
secondary actions
navigation entry
success behavior
error behavior
empty behavior
loading behavior
permission behavior
mobile layout
tablet layout
desktop layout
wide layout
```

No screen should be implemented without a clear purpose.

Worked example of a filled contract:

```txt
screen name: Order checkout
screen goal: let a signed-in user confirm and pay for their cart
user role: customer
main content: order summary, delivery details, payment method
primary action: Place order
secondary actions: Edit cart, Apply promo code
navigation entry: Cart -> Checkout
success behavior: redirect to confirmation, show order number, send receipt
error behavior: keep entered data, show field-level and payment errors, allow retry
empty behavior: redirect to cart with "Your cart is empty" empty state
loading behavior: button loading on submit, skeleton on summary fetch
permission behavior: guest is redirected to sign in, then back to checkout
mobile layout: single column, sticky pay bar at bottom
tablet layout: single column, wider container
desktop layout: two columns, summary on the right
wide layout: same two columns, capped max width
```

## 6. Route Planning

Every route must have a clear UX purpose.

For each route, define:

```txt
route path
page purpose
allowed roles
primary action
secondary actions
data required
loading state
empty state
error state
permission state
responsive behavior
SEO metadata if public
```

Rules:

```txt
Important routes must not be hidden.
Deep pages should have breadcrumbs or clear back navigation.
Restricted routes must have proper permission handling.
Public routes must have SEO friendly structure.
Every route must support loading, empty, error, and permission states.
```

## 7. Strong Responsive Design Is Mandatory

Every screen must work across all screen sizes.

Required coverage:

```txt
small mobile
large mobile
tablet portrait
tablet landscape
small laptop
standard desktop
large desktop
ultra wide screens
```

A screen is not complete until it works properly on all major sizes.

### 7.1 Responsive Breakpoints

Recommended breakpoint strategy:

```txt
mobile small: 320px to 374px
mobile standard: 375px to 430px
mobile large: 431px to 767px
tablet: 768px to 1023px
laptop: 1024px to 1279px
desktop: 1280px to 1535px
wide desktop: 1536px and above
```

### 7.2 Responsive Rules

Every screen must pass:

```txt
no horizontal overflow
no clipped content
no broken grid
no broken card layout
no unreadable text
no tiny touch targets
no hidden primary action
no overlapping elements
no broken sidebar
no broken navbar
no broken modal
no broken table
no broken chart
no broken form
no broken tabs
no broken dropdown
```

### 7.3 Mobile First and Desktop Aware

Mobile first means:

```txt
start with the smallest useful layout
prioritize core actions
reduce visual noise
stack content naturally
keep touch targets large
keep navigation simple
avoid crowded headers
avoid desktop table patterns where they do not work
```

Desktop aware means:

```txt
use available space wisely
avoid overly stretched content
use max width containers
support multi column layouts where useful
show richer data when space allows
preserve scanning and hierarchy
```

### 7.4 Internationalization, RTL, and Content Resilience

Responsive is not only about screen width. Layouts must survive translated text,
long real-world data, and right-to-left languages.

Rules:

```txt
Never assume English text length. Translations can be 30 to 50 percent longer.
Do not fix the width of buttons, labels, or chips to the English string.
Allow text to wrap; do not rely on truncation as the only strategy.
When truncating, keep the full value available via tooltip, title, or detail view.
Support right-to-left layout: use logical CSS properties, not left and right.
Mirror directional icons (back, next, chevrons) in RTL.
Keep numbers, dates, currency, and units locale-aware (section 17).
Test with the longest realistic name, email, title, and amount, not a short demo value.
Avoid text baked into images; keep copy in markup so it can be translated.
```

Always test each screen with: an empty value, a one-character value, and an
extremely long value. If any of the three breaks the layout, it is not done.

## 8. Grid Layout System

Every project must use a clear grid and layout system.

Grid must be intentional, responsive, and consistent.

Do not use random widths, random gaps, random columns, or one off layouts.

### 8.1 Grid Principles

Use grid layout to create:

```txt
consistent alignment
predictable spacing
balanced page structure
responsive card layouts
clean dashboards
controlled content width
professional visual rhythm
```

Grid must support mobile, tablet, desktop, and wide screens.

### 8.2 Page Grid

Recommended page grid:

```txt
mobile: 4 columns
tablet: 8 columns
desktop: 12 columns
wide desktop: 12 columns with max width
```

Recommended gutters:

```txt
mobile: 16px
tablet: 20px to 24px
desktop: 24px to 32px
wide desktop: 32px
```

Recommended page padding:

```txt
mobile: 16px
large mobile: 20px
tablet: 24px
desktop: 32px
wide desktop: 40px
```

### 8.3 Layout Container Rules

Use proper max widths:

```txt
auth pages: 400px to 480px
simple forms: 480px to 720px
content pages: 720px to 860px
settings pages: 860px to 1040px
marketing pages: 1200px to 1440px
dashboards: full width with safe padding
admin tables: full width with controlled density
```

Rules:

```txt
Do not let text lines become too wide.
Do not stretch cards awkwardly.
Do not use full width for everything.
Use max width where readability matters.
Use full width where data density matters.
Keep dashboard layouts balanced.
Keep marketing sections centered and readable.
```

### 8.4 Card Grid Rules

Recommended card grid behavior:

```txt
mobile: 1 column
large mobile: 1 column or 2 columns only when safe
tablet: 2 columns
laptop: 2 to 3 columns
desktop: 3 to 4 columns
wide desktop: controlled max columns
```

Rules:

```txt
Do not create too many columns on wide screens.
Do not make cards too narrow.
Do not make cards too wide.
Card height should remain visually balanced.
Actions inside cards must wrap cleanly.
Clickable cards must be easy to tap.
Card grids must not break with long text.
```

### 8.5 Dashboard Grid Rules

Dashboards must use structured grid areas.

Common dashboard layout:

```txt
page header
filter bar
stats grid
main chart area
secondary chart area
recent activity
data table
side panel if needed
```

Recommended stat grid:

```txt
mobile: 1 column
tablet: 2 columns
desktop: 4 columns
wide desktop: 4 to 6 columns only if useful
```

Rules:

```txt
Important metrics should appear first.
Charts should not become unreadable.
Tables should not crush the layout.
Filter bars should wrap cleanly.
Date range controls must stay accessible.
Dashboard spacing must remain consistent.
```

### 8.6 CSS Grid and Flex Usage

Use CSS Grid for:

```txt
page layouts
dashboard layouts
card grids
feature sections
pricing sections
gallery layouts
responsive multi column areas
```

Use Flexbox for:

```txt
button groups
inline alignment
nav items
form control alignment
card header actions
small row layouts
toolbar actions
```

Rules:

```txt
Do not use flex for complex page grids when CSS Grid is better.
Do not use grid for simple inline alignment when flex is better.
Avoid absolute positioning for normal layouts.
Avoid fixed heights unless necessary.
Prefer minmax, auto fit, and auto fill for responsive grids.
```

## 9. Spacing System

Spacing must be tokenized, consistent, and responsive.

Do not use random spacing.

### 9.1 Spacing Scale

Recommended spacing tokens:

```txt
0: 0px
1: 4px
2: 8px
3: 12px
4: 16px
5: 20px
6: 24px
8: 32px
10: 40px
12: 48px
16: 64px
20: 80px
24: 96px
32: 128px
```

### 9.2 Spacing Rules

```txt
Related items should be close.
Unrelated sections should be clearly separated.
Cards must have consistent internal padding.
Forms must have consistent field gaps.
Page containers must have consistent padding.
Section spacing must be consistent.
Mobile spacing should be compact but readable.
Desktop spacing should feel balanced.
Marketing spacing can be more spacious.
Dashboards should be compact and scannable.
```

### 9.3 Recommended Component Spacing

```txt
button internal horizontal padding: 12px to 20px
input horizontal padding: 12px to 16px
card padding mobile: 16px
card padding desktop: 20px to 24px
modal padding mobile: 20px
modal padding desktop: 24px to 32px
form field gap: 16px to 20px
form section gap: 24px to 32px
page header bottom gap: 24px to 32px
section gap mobile: 32px to 48px
section gap desktop: 64px to 96px
```

### 9.4 Layout Spacing Rules

```txt
Do not use cramped layouts.
Do not use huge empty spaces without purpose.
Do not use inconsistent vertical rhythm.
Do not mix different spacing systems.
Do not place primary actions too far from related content.
Do not separate labels from inputs too much.
Do not put unrelated actions too close together.
```

## 10. Theme and Token System

Every project must define or reference tokens before building UI.

Required token categories:

```txt
colors
typography
spacing
radius
shadows
borders
motion
z index
breakpoints
component sizes
icon sizes
chart colors
status colors
layout containers
grid gaps
```

Do not hardcode values that should come from the design system.

### 10.1 Example Token Definition

Tokens are not a concept, they are real values wired into one source of truth.
Below is a minimal, framework-neutral example using CSS custom properties. Adapt
the names to the project's existing system; do not introduce a second system.

```css
:root {
  /* color: neutral surfaces + one brand primary + semantic status */
  --color-background: #ffffff;
  --color-surface: #ffffff;
  --color-surface-muted: #f5f5f4;
  --color-foreground: #1c1917;
  --color-muted-foreground: #6b7280;
  --color-border: #e7e5e4;
  --color-primary: #2563eb;
  --color-primary-foreground: #ffffff;
  --color-ring: rgba(37, 99, 235, 0.4);
  --color-success: #16a34a;
  --color-warning: #d97706;
  --color-danger: #dc2626;

  /* spacing: 4px base scale */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-12: 48px;

  /* radius */
  --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px; --radius-xl: 16px;
  --radius-full: 9999px;

  /* typography */
  --font-sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --text-body: 15px; --text-h4: 20px; --text-h3: 24px; --text-h2: 30px;
  --leading-body: 1.55;

  /* elevation */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.06);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.08);
  --shadow-lg: 0 12px 28px rgba(0, 0, 0, 0.12);

  /* motion */
  --motion-fast: 120ms; --motion-normal: 180ms; --motion-slow: 240ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* z-index scale (see section 14) */
  --z-base: 0; --z-sticky: 100; --z-overlay: 1000; --z-modal: 1100;
  --z-popover: 1200; --z-toast: 1300;
}
```

Usage rule: components read from these variables only. A value like `padding: 17px`
or `color: #3b82f6` written directly in a component is a bug, not a style choice.

## 11. Color System

Use semantic colors, not raw colors directly.

Required color tokens:

```txt
background
foreground
surface
surfaceElevated
surfaceMuted
surfaceInverse
border
borderMuted
borderStrong
input
inputBackground
ring
overlay
primary
primaryForeground
secondary
secondaryForeground
accent
accentForeground
muted
mutedForeground
success
successForeground
warning
warningForeground
danger
dangerForeground
info
infoForeground
chart1
chart2
chart3
chart4
chart5
```

Rules:

```txt
Use mostly neutral colors.
Use one primary color for main actions.
Use semantic colors only for real status.
Do not make every section colorful.
Do not use low contrast text.
Do not use color alone to communicate meaning.
Do not randomly use gradients.
Use soft borders for structure.
Use muted backgrounds for quiet sections.
Dark mode must not be a simple inverted version of light mode.
```

### 11.1 Dark Mode Approach

Dark mode is a second set of token values, not an `invert()` filter.

Rules:

```txt
Use a dark neutral base, not pure black. Around #0b0d10 to #15181d reads better.
Use pure white text sparingly. Slightly dimmed foreground (around #e6e8ea) reduces glare.
Build elevation with lighter surfaces, not bigger shadows. Higher surface = lighter.
Reduce saturation of brand and status colors so they do not vibrate on dark.
Re-check contrast in dark mode; light-mode ratios do not carry over automatically.
Avoid large bright fills; prefer dark surfaces with accent text and borders.
Images and logos may need a dark-mode variant or a subtle background plate.
Respect the system preference by default, and remember the user's manual choice.
```

Implement dark mode by overriding the same token names under a `.dark` class or
`prefers-color-scheme`, so components never branch on theme themselves.

### 11.2 Color Budget — Use Few Colors

Too many colors is the most common way a clean design starts to look cheap and
busy. Color must be rationed. A professional screen reads as mostly neutral with a
small amount of color used on purpose.

Hard limits:

```txt
One primary accent for actions and key emphasis. Not two competing accents.
Neutrals (background, surface, text, border) do most of the work on every screen.
Status colors (success, warning, danger, info) are reserved for real status only.
On any single view, aim for at most one accent plus the necessary status colors.
In a repeating group (cards, list rows, badges), do not rotate through many hues.
A "rainbow" of category colors is decoration, not information — avoid it.
```

The badge / tag test:

```txt
If several items each get a different colored badge purely to look varied,
that is too many colors. Pick ONE quiet badge style (for example neutral or a
soft tint of the primary) and let the label text carry the meaning.
Reserve a distinct color ONLY when it signals real status the user must notice
(for example "Sold out" in danger, "New" in the single accent).
Never use color as the only signal — keep the text label too (section 22).
```

Quick self-check before shipping a screen:

```txt
Count the distinct accent/status hues visible at once. More than 2-3 is a smell.
Could this element be neutral instead of colored? If yes, make it neutral.
Does every colored element earn its color by meaning, not by decoration?
Remove the weakest color first; the design almost always looks calmer.
```

When in doubt: fewer colors, more neutral. Hierarchy comes from size, weight,
spacing, and contrast first — color is the last tool, not the first.

## 12. Typography System

Required text styles:

```txt
display
heading1
heading2
heading3
heading4
bodyLarge
body
bodySmall
caption
label
button
code
```

Recommended scale:

```txt
display: 48px to 64px
heading1: 36px to 44px
heading2: 28px to 34px
heading3: 22px to 26px
heading4: 18px to 22px
bodyLarge: 16px to 18px
body: 14px to 16px
bodySmall: 13px to 14px
caption: 12px to 13px
label: 12px to 14px
button: 14px to 16px
```

Rules:

```txt
Use limited font sizes.
Use hierarchy through size, weight, spacing, and color.
Do not overuse bold text.
Do not use all caps for normal labels.
Keep body text readable.
Keep line height comfortable.
Use sentence case for most UI labels.
Do not use decorative fonts for functional UI.
Headings must scale down on mobile.
Long headings must wrap cleanly.
```

## 13. Border Radius System

Recommended radius tokens:

```txt
none: 0px
xs: 4px
sm: 6px
md: 8px
lg: 12px
xl: 16px
2xl: 20px
full: 9999px
```

Enterprise default:

```txt
buttons: 8px
inputs: 8px
cards: 12px
modals: 16px
drawers: 16px
badges: 9999px
avatars: 9999px
```

Rules:

```txt
Do not use random radius values.
Do not make everything overly rounded.
Do not mix sharp and rounded styles randomly.
Use medium radius for professional products.
Use full radius only for pills, badges, avatars, and toggles.
Radius must match the brand personality.
```

## 14. Shadow and Elevation

Define shadow levels. Recommended starting values:

```txt
none:  none
sm:    0 1px 2px rgba(0,0,0,0.06)
md:    0 4px 12px rgba(0,0,0,0.08)
lg:    0 12px 28px rgba(0,0,0,0.12)
xl:    0 24px 48px rgba(0,0,0,0.16)
focus: 0 0 0 3px var(--color-ring)
```

Rules:

```txt
Use subtle shadows.
Prefer border plus subtle background for cards.
Use stronger elevation only for modals, popovers, dropdowns, and command palettes.
Do not use heavy outdated shadows.
Dark mode should not rely on shadows alone.
Use overlay for modal depth.
```

Z-index must be a small, named scale, never arbitrary numbers like 9999 scattered
across files. Recommended order, lowest to highest:

```txt
base:    0
sticky:  100   (sticky headers, sticky toolbars)
overlay: 1000  (drawer and modal backdrops)
modal:   1100  (modals, dialogs, sheets)
popover: 1200  (dropdowns, tooltips, menus over modals)
toast:   1300  (toasts and global notifications)
```

Rule: anything that must sit above a modal (a toast, a confirm dialog) uses the
next layer up. Do not invent one-off values to win a stacking fight.

## 15. Component Standards

### 15.1 Buttons

Required variants:

```txt
primary
secondary
outline
ghost
destructive
link
success
warning
```

Required sizes:

```txt
xs
sm
md
lg
xl
icon
```

Recommended heights:

```txt
xs: 28px
sm: 32px
md: 40px
lg: 44px
xl: 48px
```

Rules:

```txt
One primary action per section.
Primary buttons must be obvious but not loud.
Secondary buttons must be quiet.
Ghost buttons are for low priority actions.
Destructive buttons must be clearly dangerous.
Loading buttons must prevent duplicate submission.
Disabled buttons should explain why when needed.
Icon buttons need accessible labels.
Button text must use action verbs.
Mobile buttons must be easy to tap.
```

Note on touch: the heights above are visual sizes. On touch devices, any button
below 44px (xs, sm, md) must still expose at least a 44x44px tap area via padding
or min-height, per section 22.1. Prefer lg or xl for primary actions on mobile.

### 15.2 Inputs

Required input types:

```txt
text
email
password
number
search
phone
url
date
time
file
select
textarea
checkbox
radio
switch
combobox
otp
```

Rules:

```txt
Every input must have a label.
Placeholder is not a replacement for label.
Helper text should explain complex requirements.
Error text must be clear.
Required fields must be marked consistently.
Disabled fields must be visually clear.
Readonly fields must not look broken.
Password fields should support show and hide.
Search inputs should support clear action.
File inputs should show selected file and validation.
```

### 15.3 Forms

Rules:

```txt
Mobile forms should usually be single column.
Desktop forms may use two columns only when fields are related.
Labels must remain visible.
Inputs must be full width on mobile.
Submit action must be easy to reach.
Error messages must not break layout.
Keyboard opening must not hide active field.
Long forms should be grouped into sections.
Danger zone must remain separated.
Unsaved changes must be handled for important forms.
```

Validation timing:

```txt
Do not show errors while the user is still typing in an untouched field.
Validate a field on blur, after the user has left it.
Re-validate on change once a field already has an error, so it can clear live.
Validate everything on submit and move focus to the first invalid field.
Show one clear message per field; do not stack duplicate messages.
Confirm success explicitly; do not leave the user guessing if it saved.
Disable or show loading on the submit button to prevent double submission.
```

### 15.4 Modals and Dialogs

Required parts:

```txt
overlay
container
header
title
description
body
footer
primary action
secondary action
close action
```

Rules:

```txt
Title must clearly explain purpose.
Description must explain context or consequence.
Primary action must be obvious.
Destructive action must be styled dangerous.
Close button must be available unless intentionally blocking.
Focus must be trapped.
Focus must return to trigger after close.
Long content must scroll inside the modal body.
Mobile modals may become full screen or bottom sheets.
Footer actions must remain reachable.
```

### 15.5 Cards

Rules:

```txt
Use cards to group related information.
Keep padding consistent.
Use clear hierarchy.
Clickable cards must have interaction states.
Do not overload cards with actions.
Use badges for status.
Use skeleton cards while loading.
Avoid nested cards unless necessary.
Use subtle border before heavy shadow.
Cards must adapt cleanly in grids.
```

### 15.6 Tables

Required features when applicable:

```txt
search
filtering
sorting
pagination
column visibility
row actions
bulk actions
selected count
loading state
empty state
error state
sticky header
responsive behavior
```

Mobile table strategies:

```txt
convert rows into cards
hide low priority columns
use horizontal scroll only when acceptable
use detail view for full row data
use compact labels inside mobile cards
```

Rules:

```txt
Never let tables destroy mobile layout.
Important row actions must remain accessible.
Status must remain visible.
Numbers must remain readable.
Bulk selection must work on mobile if supported.
Filters must move into drawer or sheet on small screens.
```

### 15.7 Alerts and Toasts

Alert types:

```txt
info
success
warning
error
neutral
```

Rules:

```txt
Use alerts for persistent page level messages.
Use toasts for temporary feedback.
Errors must explain what happened and what to do next.
Success toasts should be short.
Warnings must be actionable.
Do not show too many toasts.
Critical errors should not disappear too quickly.
Use icons consistently.
```

### 15.8 Navigation

Navigation must adapt by screen size and role.

Rules:

```txt
Current route must be visible.
Labels must be clear.
Icons should have labels where needed.
Mobile navigation must be thumb friendly.
Desktop navigation must support scanning.
Sidebar collapse must preserve usability.
Breadcrumbs should exist in deep apps.
User menu must include account and logout.
Use consistent active states.
Avoid hidden critical routes.
```

### 15.9 Icons and Iconography

Icons carry a large part of how clean and modern a product feels. They must look
like one calm, intentional family — never a mix of random clip art, emoji, and
mismatched styles. The default direction is: very clean, very minimal, rounded.

Style direction:

```txt
Use minimal line (outline / stroke) icons as the default. They read cleaner and lighter.
Prefer a rounded icon style: round line caps, round line joins, soft corners.
Keep one consistent stroke width across the whole set (commonly 1.5px or 2px).
Use a geometric, simple, modern look. Avoid detailed, skeuomorphic, or decorative icons.
Pick ONE icon library and use it everywhere. Do not mix two icon sets.
Do not mix outline and filled styles randomly. If filled is used, reserve it for the
active or selected state of the same icon, not as a separate look.
```

Recommended rounded-friendly sets (pick one):

```txt
Lucide (rounded caps, 2px, very clean) — strong default.
Phosphor (has a dedicated rounded weight).
Heroicons (outline set, soft and minimal).
Feather (light, rounded, minimal).
Material Symbols (set "Rounded" variant if used).
```

If the platform ships SF Symbols (Apple) or Material Symbols, use the rounded
variant and follow the platform conventions rather than importing a second set.

Sizing and alignment (tokens, section 10):

```txt
Define icon size tokens, do not use random px values.
Typical scale: xs 14, sm 16, md 20, lg 24, xl 32.
Inline icons should match the text size and sit on the text baseline / optical center.
Match icon size to control size: 16-20 inside buttons and inputs, 20-24 in nav.
Keep icons on the pixel grid so strokes stay crisp; avoid fractional sizes.
Give touch icon-buttons a 44x44px target even if the glyph is 20px (section 22.1).
```

Color and weight:

```txt
Icons inherit currentColor by default; do not hardcode icon colors.
Default icons are neutral (text or muted-foreground), not brand-colored.
Use the single primary accent only for the active or primary icon (color budget, 11.2).
Status icons use the matching status color and always pair with text, never color alone.
Do not use many colored icons in one view — that reads busy, not premium.
```

Accessibility:

```txt
Decorative icons: aria-hidden="true" and no label.
Meaningful icon-only buttons: provide an accessible name (aria-label) and a tooltip.
Never rely on an icon alone to convey critical meaning; pair it with text where it matters.
Ensure icon and its background meet 3:1 non-text contrast (section 22.1).
```

Production note on emoji:

```txt
Emoji are not a substitute for a real icon set in professional UI.
They render inconsistently across platforms and cannot be restyled or recolored.
Acceptable only for casual, playful, or prototype contexts, and even then sparingly.
For enterprise and production UI, use a proper rounded line-icon library.
```

The simple test: if you removed all color, the icons should still look like one
clean, evenly weighted, rounded family. If they look like they came from different
apps, the iconography is not done.

## 16. Page Type Standards

### 16.1 Dashboard Pages

Required:

```txt
page title
date range control if relevant
stat cards
charts
recent activity
filters
data freshness indicator when needed
loading state
empty state
error state
responsive grid layout
```

### 16.2 List Pages

Required:

```txt
search
filters
sort
pagination or infinite scroll
bulk actions when needed
row actions
empty state
loading state
error state
create action
responsive table or card layout
```

### 16.3 Detail Pages

Required:

```txt
summary section
metadata
main actions
secondary actions
tabs or sections
activity log when needed
edit action
archive or delete action if allowed
related data
responsive layout
```

### 16.4 Settings Pages

Required:

```txt
grouped sections
clear descriptions
save states
danger zone
security section when needed
billing section when needed
team or roles section when needed
confirmation dialogs
```

### 16.5 Auth Pages

Required:

```txt
clear title
simple form
password visibility toggle
forgot password link
validation messages
loading state
secure error copy
responsive layout
```

### 16.6 Marketing Pages

Required:

```txt
hero section
clear value proposition
primary CTA
secondary CTA
social proof when available
features
how it works
pricing if needed
FAQ
footer
responsive layout
SEO friendly structure
```

## 17. Charts and Data Visualization

Every chart must include:

```txt
clear title
short description when useful
axis labels when needed
legend when needed
tooltip
loading state
empty state
error state
responsive behavior
accessible colors
formatted values
```

Rules:

```txt
Use line charts for trends.
Use bar charts for comparisons.
Use pie or donut only for simple proportions.
Avoid 3D charts.
Avoid too many colors.
Do not distort scales.
Do not hide important labels.
Chart legends must wrap or move below on mobile.
Charts that are unreadable on mobile must provide summary cards.
```

Number formatting:

```txt
1,200
12.5K
1.2M
23%
$1,250
PKR 120,000
2.4 GB
350 ms
1h 24m
```

## 18. Loading, Empty, Error, and Success States

### 18.1 Loading

Use:

```txt
skeletons for pages and cards
spinner for short inline actions
progress bar for long tasks
button loading for form submit
inline loading for small sections
```

Rules:

```txt
Do not show blank screens.
Keep layout stable.
Prevent duplicate actions.
Use skeletons that match final layout.
Do not show spinner forever without message.
```

### 18.2 Empty States

Structure:

```txt
icon or illustration
clear title
helpful description
primary action
secondary action when useful
```

Rules:

```txt
Explain why it is empty.
Tell user what to do next.
Do not create dead ends.
Differentiate no data from no search results.
```

### 18.3 Error States

Must explain:

```txt
what happened
what user can do next
retry option when possible
```

Rules:

```txt
Avoid raw technical errors.
Do not expose sensitive details.
Use friendly but direct language.
Provide retry.
Preserve user data when possible.
```

### 18.4 Success States

Define:

```txt
confirmation message
where user stays or redirects
next recommended action
whether toast or page state is used
whether undo is available
```

### 18.5 Content and Microcopy

Copy is part of the interface. Weak words break trust faster than weak pixels.

Rules:

```txt
Use clear, plain language. Avoid jargon and internal terms.
Buttons name the action: "Save changes", "Delete order", not "OK" or "Submit".
Use sentence case for labels and buttons, not Title Case or ALL CAPS.
Errors say what happened and what to do next, in the user's words.
Never expose raw technical errors, stack traces, or codes alone.
Empty states tell the user the next step, not just "No data".
Be consistent: one term per concept across the whole product.
Keep it short. If a sentence can lose words without losing meaning, cut them.
Write numbers, dates, and currency in the user's locale format (section 17).
```

Examples:

```txt
Weak:   "Error: request failed (500)"
Better: "We couldn't place your order. Please try again in a moment."

Weak:   "Are you sure?"
Better: "Delete invoice INV-1042? This cannot be undone."

Weak:   "No items."
Better: "No orders yet. Create your first order to see it here."
```

## 19. Destructive Actions

Destructive actions include:

```txt
delete
remove
archive
cancel
revoke
reset
discard
disable
block
ban
clear
disconnect
```

Rules:

```txt
Use danger styling.
Ask confirmation for permanent actions.
Mention exact item name.
Explain consequence.
Use undo when possible.
Separate destructive actions from normal actions.
Do not make destructive action the default focused action.
High risk actions may require typed confirmation.
```

## 20. Permissions and Role Based UI

For every role, define:

```txt
default landing page
available navigation
restricted pages
primary actions
dangerous actions
settings access
data visibility
upgrade or permission request path
```

Rules:

```txt
Frontend permissions must match backend permissions.
Hide actions when user should not see them.
Disable actions with explanation when discoverability is useful.
Permission denied pages must be clear.
Role based navigation must be consistent.
Sensitive actions should be logged.
```

## 21. Search, Filters, Pagination, and Infinite Scroll

Search rules:

```txt
Search input must be visible where discovery matters.
Use placeholder to show searchable fields.
Support clear search.
Show loading while searching.
Show empty search result.
Debounce remote search.
Preserve filters when useful.
Show active filters.
Allow reset filters.
```

Filter rules:

```txt
Use simple filters first.
Use advanced filters only when needed.
Use drawer for complex filters.
Show selected filter count.
Do not hide applied filters.
```

Pagination is preferred for:

```txt
admin tables
reports
structured lists
search results
large datasets
```

Infinite scroll is preferred for:

```txt
feeds
social content
discovery content
mobile browsing
```

## 22. Accessibility Acceptance Criteria

Every page must pass:

```txt
keyboard navigation works
focus state is visible
interactive elements have accessible names
forms have labels
errors are linked to fields
color contrast is readable
tap targets are usable
semantic headings are logical
modals trap focus
menus support keyboard
status is not color only
reduced motion is respected
```

### 22.1 Accessibility Targets (Concrete)

The list above is the intent. These are the measurable thresholds that satisfy it.
Target WCAG 2.1 AA as the baseline.

```txt
Text contrast: at least 4.5:1 for body text, 3:1 for large text (24px, or 19px bold).
Non-text contrast: at least 3:1 for icons, borders, focus rings, and UI controls.
Touch targets: at least 44x44px on touch devices, with spacing so they are not mis-tapped.
Focus ring: visible on every interactive element, at least 2px, with 3:1 contrast.
Do not remove outlines without replacing them with an equally visible focus style.
Color is never the only signal: pair it with text, icon, or pattern.
Every input has a programmatic label (label element or aria-label).
Errors are tied to their field via aria-describedby and announced to screen readers.
Headings follow a logical order (one h1, no skipped levels).
Modals trap focus, close on Escape, and return focus to the trigger on close.
Motion respects prefers-reduced-motion (see section 23).
Hit Tab through the whole page: order is logical and nothing is unreachable.
```

A quick manual pass: navigate the entire screen with the keyboard only, then zoom
the browser to 200 percent. If anything is unreachable, hidden, or overlapping, fix
it before shipping.

## 23. Motion and Animation

Allowed motion:

```txt
fade
scale
slide
collapse
expand
skeleton shimmer
progress
micro interaction
```

Recommended durations:

```txt
fast: 120ms
normal: 180ms
slow: 240ms
modal: 200ms to 300ms
```

Recommended easing (keep one standard curve, do not mix many):

```txt
standard: cubic-bezier(0.2, 0, 0, 1)   (most transitions)
entrance: cubic-bezier(0, 0, 0, 1)     (elements appearing)
exit:     cubic-bezier(0.4, 0, 1, 1)   (elements leaving)
```

Rules:

```txt
Motion must help understanding.
Do not slow the user.
Avoid excessive bounce.
Respect reduced motion.
Keep easing consistent.
Do not animate everything.
```

Always honor reduced-motion. Provide a global fallback so no screen ignores it:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## 24. Frontend Implementation Rules

Before creating UI, inspect:

```txt
existing theme
existing components
Tailwind config
global CSS variables
dark mode strategy
component variants
layout wrappers
form system
modal system
table system
navigation system
```

Rules:

```txt
Use existing architecture.
Reuse components.
Do not duplicate similar components.
Do not introduce unnecessary libraries.
Do not hardcode theme values.
Use typed props.
Use variants for reusable components.
Keep components composable.
Keep source code clean.
Test all states.
```

### 24.1 Performance Budgets

Performance is a UX requirement, not a separate concern. A slow, shifting page
fails the same way a broken layout does. Treat these as default budgets and adjust
per project, measured on a mid-range device and throttled network.

```txt
Largest Contentful Paint (LCP): under 2.5s.
Interaction to Next Paint (INP): under 200ms.
Cumulative Layout Shift (CLS): under 0.1 (reserve space for images, ads, embeds).
First load JavaScript: keep lean; question every added dependency.
Images: correctly sized, modern format, lazy-loaded below the fold.
Fonts: limit families and weights; avoid invisible-text flashes during load.
No layout shift when async content, skeletons, or banners load in.
Defer non-critical work; do not block first paint on analytics or chat widgets.
```

If a feature cannot meet the budget, that is a design decision to make on purpose
and document, not an accident to discover in production.

## 25. MCP Assisted UI UX Workflow

When MCP tools are available, use them carefully.

### 25.1 Figma MCP

Use for:

```txt
reading selected frames
understanding layout
extracting spacing
checking typography
checking colors
matching components
design to code implementation
```

Rules:

```txt
Ask for Figma URL or selected frame when missing.
Do not modify Figma unless explicitly asked.
Do not guess design if Figma exists.
Extract reusable patterns.
Match the design system, not only pixels.
```

### 25.2 shadcn MCP

Use for:

```txt
checking available components
using correct component APIs
installing approved components
building clean React UI
```

Rules:

```txt
Prefer existing project components first.
Use shadcn only when it fits the stack.
Do not install unnecessary components.
Do not create custom components when standard one fits.
Keep variants reusable.
```

### 25.3 Playwright MCP

Use for:

```txt
opening local app
testing flows
checking buttons
checking forms
checking modals
checking mobile layout
checking accessibility snapshots
validating interactions
```

### 25.4 Chrome DevTools MCP

Use for:

```txt
console errors
network failures
hydration errors
layout overflow
performance warnings
slow resources
runtime debugging
```

## 26. Standard Workflow for Every UI Task

### Step 1: Understand

Review:

```txt
project purpose
target users
user roles
current app flow
current routes
current theme
existing components
layouts
design references
technical constraints
```

### Step 2: Ask Questions

Ask before implementation when unclear.

Do not assume:

```txt
brand color
layout direction
grid strategy
target device
user role
primary action
data structure
chart type
modal behavior
destructive action behavior
theme style
```

### Step 3: Audit

Check:

```txt
inconsistent components
random spacing
broken grid
broken mobile layout
missing states
weak hierarchy
unclear actions
accessibility issues
unhandled errors
poor forms
bad typography
bad color usage
```

### Step 4: Plan

Create:

```txt
UI UX audit
app flow improvement plan
route plan
responsive layout plan
grid layout plan
spacing plan
component standardization plan
implementation plan
QA plan
```

### Step 5: Implement

Rules:

```txt
Use existing architecture.
Reuse components.
Use tokens.
Use grid layout properly.
Keep spacing consistent.
Keep code clean.
Avoid unnecessary dependencies.
Avoid breaking changes.
Make small focused changes.
Keep variants reusable.
Test all states.
Do not ignore edge cases.
```

### Step 6: QA

Validate:

```txt
mobile small
mobile standard
mobile large
tablet
laptop
desktop
wide desktop
light mode
dark mode
keyboard navigation
forms
modals
dropdowns
tables
charts
loading
empty
error
success
console
network
performance
```

### Step 7: Report

After implementation, report:

```txt
what changed
why it changed
components updated
layout improvements
grid improvements
spacing improvements
responsive improvements
states handled
accessibility improvements
known limitations
recommended next steps
```

## 27. Responsive Acceptance Criteria

A screen passes responsive QA only if:

```txt
it works at 320px width
it works at 375px width
it works at 430px width
it works at 768px width
it works at 1024px width
it works at 1280px width
it works at 1536px width
there is no horizontal overflow
all actions are reachable
all text is readable
all forms are usable
all modals fit
all tables have a mobile strategy
all charts remain understandable
navigation remains usable
primary action remains clear
grid layout does not break
spacing remains consistent
```

## 28. App Flow Acceptance Criteria

An app flow is complete only if:

```txt
entry point is clear
steps are logical
navigation is predictable
user never gets stuck
success state is clear
errors can be recovered
empty states guide action
permission states explain access
loading states are visible
back and cancel behavior is safe
mobile flow works
desktop flow works
role based behavior works
deep links work if supported
```

## 29. Final Definition of Done

A UI UX task is complete only when:

```txt
the screen is clean and minimal
the layout is production grade
the grid system is consistent
the spacing system is consistent
the main action is clear
all common states are handled
components follow the design system
mobile layout works
tablet layout works
desktop layout works
wide layout works
dark mode works if supported
accessibility basics are covered
loading state exists
empty state exists
error state exists
forms validate properly
modals behave correctly
alerts are useful
danger actions are protected
no console errors exist
no layout overflow exists
implementation uses existing architecture
code is clean and reusable
```

## 30. Master Prompt for Every Project

Use this prompt at the start of every new UI UX project:

```txt
Act as a senior enterprise UI UX designer, product designer, design system architect, and frontend experience lead.

The design direction must be clean, minimal, modern, professional, production grade, accessible, responsive, scalable, and easy to maintain.

Before implementation, inspect the product purpose, target users, user roles, app flow, routes, navigation, existing theme, design tokens, typography, color system, spacing, radius, shadows, grid layout, page containers, components, forms, modals, tables, cards, charts, alerts, loading states, empty states, error states, accessibility, responsiveness, dark mode, and performance.

Do not make random visual changes.
Do not introduce unnecessary libraries.
Do not create duplicate components.
Do not hardcode colors, spacing, radius, shadows, typography, grid values, or breakpoints.
Use existing theme tokens and components wherever possible.

Ask questions before implementation if anything is unclear.

Standardize buttons, inputs, textareas, selects, checkboxes, radio buttons, switches, cards, modals, dialogs, drawers, alerts, toasts, badges, tables, tabs, navigation, charts, empty states, loading states, error states, typography, color scheme, border radius, shadows, spacing, grid layout, icons, and graphics.

Every screen must be strongly responsive across small mobile, large mobile, tablet, laptop, desktop, and wide desktop.

Every component must support default, hover, active, focus, disabled, loading, error, success, mobile responsiveness, accessibility, and dark mode where supported.

Before coding, create a UI UX audit, app flow map, responsive layout plan, grid layout plan, spacing plan, component standardization plan, and implementation plan.

After approval, implement carefully using existing architecture.

After implementation, test with browser tools, check console errors, network failures, layout overflow, responsiveness, accessibility basics, app flow completion, and report final changes.
```

## 31. Final Rule

A mature product is not a collection of beautiful screens.

A mature product is a complete experience.

Every screen must be clean, minimal, professional, production grade, strongly responsive, properly spaced, grid aligned, accessible, and connected to a clear app flow.

If the design looks good but the flow is confusing, it is not complete.

If the desktop works but mobile breaks, it is not complete.

If spacing is random, it is not production grade.

If components are inconsistent, it is not enterprise level.

If users get stuck, the UX has failed.
