---
name: Nception Monitoring
description: Video analytics console for security operators (client app) and the people who set it up (admin console).
colors:
  background: "hsl(220 23% 97%)"
  foreground: "hsl(222 47% 11%)"
  card: "hsl(0 0% 100%)"
  card-foreground: "hsl(222 47% 11%)"
  popover: "hsl(0 0% 100%)"
  popover-foreground: "hsl(222 47% 11%)"
  primary: "hsl(217 91% 50%)"
  primary-foreground: "hsl(0 0% 100%)"
  secondary: "hsl(220 14% 94%)"
  secondary-foreground: "hsl(222 47% 11%)"
  muted: "hsl(220 14% 95%)"
  muted-foreground: "hsl(220 12% 40%)"
  accent: "hsl(214 95% 96%)"
  accent-foreground: "hsl(217 91% 38%)"
  success: "hsl(152 69% 28%)"
  success-foreground: "hsl(0 0% 100%)"
  success-soft: "hsl(152 50% 93%)"
  success-text: "hsl(152 69% 25%)"
  warning: "hsl(38 92% 50%)"
  warning-foreground: "hsl(222 47% 11%)"
  warning-soft: "hsl(40 95% 91%)"
  warning-text: "hsl(32 90% 28%)"
  destructive: "hsl(0 72% 46%)"
  destructive-foreground: "hsl(0 0% 100%)"
  destructive-soft: "hsl(0 80% 96%)"
  destructive-text: "hsl(0 72% 40%)"
  mark-good: "hsl(142 71% 45%)"
  mark-bad: "hsl(0 84% 60%)"
  mark-neutral: "hsl(198 93% 60%)"
  brand-from: "hsl(217 91% 60%)"
  brand-to: "hsl(188 86% 53%)"
  dark:
    background: "hsl(224 47% 8%)"
    foreground: "hsl(210 40% 96%)"
    card: "hsl(224 40% 11%)"
    primary: "hsl(213 94% 62%)"
    primary-foreground: "hsl(224 47% 8%)"
    muted: "hsl(223 33% 14%)"
    muted-foreground: "hsl(218 15% 62%)"
    success: "hsl(152 69% 28%)"
    success-foreground: "hsl(0 0% 100%)"
    success-soft: "hsl(152 40% 14%)"
    success-text: "hsl(152 55% 60%)"
    warning: "hsl(38 92% 55%)"
    warning-foreground: "hsl(224 47% 8%)"
    warning-soft: "hsl(35 50% 14%)"
    warning-text: "hsl(38 92% 65%)"
    destructive: "hsl(0 63% 45%)"
    destructive-foreground: "hsl(0 0% 100%)"
    destructive-soft: "hsl(0 45% 16%)"
    destructive-text: "hsl(0 85% 74%)"
typography:
  page-title: { fontFamily: Inter, fontSize: 1.5rem, fontWeight: 600 }
  section-title: { fontFamily: Inter, fontSize: 1rem, fontWeight: 600 }
  body: { fontFamily: Inter, fontSize: 0.875rem, fontWeight: 400 }
  caption: { fontFamily: Inter, fontSize: 0.75rem, fontWeight: 400 }
  2xs: { fontFamily: Inter, fontSize: 0.6875rem, fontWeight: 500 }
rounded:
  sm: 8px
  md: 10px
  lg: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 20px
components:
  page: { backgroundColor: "{colors.background}", textColor: "{colors.foreground}" }
  page-caption: { backgroundColor: "{colors.background}", textColor: "{colors.muted-foreground}" }
  page-link: { backgroundColor: "{colors.background}", textColor: "{colors.primary}" }
  card: { backgroundColor: "{colors.card}", textColor: "{colors.card-foreground}" }
  card-caption: { backgroundColor: "{colors.card}", textColor: "{colors.muted-foreground}" }
  card-link: { backgroundColor: "{colors.card}", textColor: "{colors.primary}" }
  card-good: { backgroundColor: "{colors.card}", textColor: "{colors.success-text}" }
  card-warning: { backgroundColor: "{colors.card}", textColor: "{colors.warning-text}" }
  card-bad: { backgroundColor: "{colors.card}", textColor: "{colors.destructive-text}" }
  popover: { backgroundColor: "{colors.popover}", textColor: "{colors.popover-foreground}" }
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.primary-foreground}", rounded: "{rounded.md}" }
  button-secondary: { backgroundColor: "{colors.secondary}", textColor: "{colors.secondary-foreground}", rounded: "{rounded.md}" }
  button-confirm: { backgroundColor: "{colors.success}", textColor: "{colors.success-foreground}", rounded: "{rounded.md}" }
  button-delete: { backgroundColor: "{colors.destructive}", textColor: "{colors.destructive-foreground}", rounded: "{rounded.md}" }
  filter-on: { backgroundColor: "{colors.accent}", textColor: "{colors.primary}" }
  menu-hover: { backgroundColor: "{colors.accent}", textColor: "{colors.accent-foreground}" }
  tag-good: { backgroundColor: "{colors.success-soft}", textColor: "{colors.success-text}" }
  tag-warning: { backgroundColor: "{colors.warning-soft}", textColor: "{colors.warning-text}" }
  tag-bad: { backgroundColor: "{colors.destructive-soft}", textColor: "{colors.destructive-text}" }
  tag-plain: { backgroundColor: "{colors.muted}", textColor: "{colors.muted-foreground}" }
  solid-warning: { backgroundColor: "{colors.warning}", textColor: "{colors.warning-foreground}" }
  box-good: { backgroundColor: "{colors.mark-good}" }
  box-bad: { backgroundColor: "{colors.mark-bad}" }
  box-neutral: { backgroundColor: "{colors.mark-neutral}" }
  logo-start: { backgroundColor: "{colors.brand-from}" }
  logo-end: { backgroundColor: "{colors.brand-to}" }
  sidebar: { backgroundColor: "{colors.dark.background}", textColor: "{colors.dark.foreground}" }
  sidebar-caption: { backgroundColor: "{colors.dark.background}", textColor: "{colors.dark.muted-foreground}" }
  sidebar-link-on: { backgroundColor: "{colors.dark.background}", textColor: "{colors.dark.primary}" }
  dark-card: { backgroundColor: "{colors.dark.card}", textColor: "{colors.dark.foreground}" }
  dark-tag-plain: { backgroundColor: "{colors.dark.muted}", textColor: "{colors.dark.muted-foreground}" }
  dark-button-primary: { backgroundColor: "{colors.dark.primary}", textColor: "{colors.dark.primary-foreground}" }
  dark-button-confirm: { backgroundColor: "{colors.dark.success}", textColor: "{colors.dark.success-foreground}" }
  dark-button-delete: { backgroundColor: "{colors.dark.destructive}", textColor: "{colors.dark.destructive-foreground}" }
  dark-solid-warning: { backgroundColor: "{colors.dark.warning}", textColor: "{colors.dark.warning-foreground}" }
  dark-tag-good: { backgroundColor: "{colors.dark.success-soft}", textColor: "{colors.dark.success-text}" }
  dark-tag-warning: { backgroundColor: "{colors.dark.warning-soft}", textColor: "{colors.dark.warning-text}" }
  dark-tag-bad: { backgroundColor: "{colors.dark.destructive-soft}", textColor: "{colors.dark.destructive-text}" }
---

## Overview

The duty desk of a security room: one person, a long shift, many cameras, and a decision to make
every few minutes. The pictures are the content. The interface around them is quiet, light and plain,
so that the one thing that needs a person stands out.

Two apps share one look:

- **Client app** (operators and client admins): few pages, large pictures, light top navigation. It
  answers "what happened, and what do I need to decide?".
- **Admin console** (people who set the system up): tables and forms behind a navy sidebar. Denser,
  never seen by an operator.

## Colors

A colour is a statement. Slate and white carry the interface, blue says "you can act here", and
green, amber and red report a state. Nothing is coloured for decoration.

| Colour | Means | Used for |
|:--|:--|:--|
| `primary` (blue) | you can act here, or this is selected | main button, links, active filter and page |
| `success` (green) | confirmed, correct or working | confirmed event, helmet present, live camera |
| `warning` (amber) | look at this | needs review, weak match, person not in the database, a moment worth watching |
| `destructive` (red) | wrong or broken, or about to be lost | violation, error, offline camera, delete, stop a camera |
| `muted` (grey) | no judgement | rejected event, plate number, switched off |

Each state colour comes in three strengths:

- **Solid** (`bg-success`): buttons and small dots. Text on it is `text-success-foreground`.
- **Soft** (`bg-success-soft`): tags, counters and message boxes.
- **Text** (`text-success-text`): words and icons on the page, on a card or on the soft colour. The
  solid colour is never used for text.

On top of a photo or video use `mark-good`, `mark-bad` and `mark-neutral`. They are brighter and do not
change with the theme, because the picture under them does not either. Labels on a picture are white on
`bg-black/70`.

The type of an event (face, safety gear, plate) is written in words on a dark label. It never gets a
colour, or it would be read as a state.

`brand-from` and `brand-to` belong to the logo and the login headline only.

The `dark` class is not a user setting. It switches one area to navy: the admin sidebar and the login
brand panel.

## Typography

Inter everywhere, in few sizes. Body text is `text-sm`; captions are `text-xs`; `text-2xs` (11px) is the
smallest size and only for labels on pictures and dense card captions. Weight, not size, marks what
matters. Times, counts and percentages that change or line up in columns use `tabular-nums`.

## Layout

Pictures get the space and controls stay in one row above them. Everything works at 390px without
scrolling sideways; on a phone the navigation moves to the bottom. The main action of a page is
reachable without scrolling.

## Elevation & Depth

Flat. A white card on the slate page with a 1px border is enough. Shadows are for things that float:
menus, dialogs and a card under the pointer.

## Shapes

`rounded-lg` or `rounded-xl` for cards and pictures, `rounded-md` for controls and tags, `rounded-full`
for counters, dots and avatars.

## Motion

Only to report a change: a menu opening, a live dot pulsing. Nothing moves to attract attention.

## Voice & Content Strategy

Say what happened and what to do next, in the operator's words: "Is this Kasenov Daniyar?", not
"Verify match". An error names what failed. Every text goes through `t("…")` with Russian as the key and
an entry in both `src/shared/i18n/dict/en.ts` and `kk.ts`; Kazakh and Russian are often longer than
English, so buttons must be able to wrap.

Match values are called similarity, never accuracy. Real matches score 40 to 60%, so a number in that
range is not a problem to highlight by itself; the journal's `needs_review` decides.

## Components

Use what is in `src/shared/ui` before writing something new.

- **Buttons:** one `default` (blue) button per view. `success` only for confirming, `destructive` only for
  deleting and for stopping a camera. "No" in a review is an `outline` button with `text-destructive-text`.
- **Event state:** always `StatusTag`. It decides both the wording and the colour.
- **Match score** in search results: a grey tag in the place of the state. How alike two faces are is not good or
  bad, and never proof that it is the same person.
- **Message boxes:** `border-warning/40 bg-warning-soft text-warning-text`, or
  `border-destructive/30 bg-destructive-soft text-destructive-text` with `role="alert"`.
- **Dots:** always next to a word that says the same thing.

## Do's and Don'ts

- **Do** pair every state colour with a word or an icon; some operators cannot tell red from green.
- **Do** show an empty, a loading and a failed state for everything that is fetched.
- **Do** change a colour here and in `src/app/styles/global.scss` together.
- **Don't** write Tailwind palette classes (`bg-green-700`) or hex colours in components.
- **Don't** use red for a playhead, a recording mark or "live": red is a problem.
- **Don't** add a second accent colour, gradients or decorative icons.
