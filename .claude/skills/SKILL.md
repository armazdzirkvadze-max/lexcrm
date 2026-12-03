# Frontend Design Skill — LexCRM

## Typography Scale
Use a strict type system. No arbitrary font sizes.

| Role        | Size  | Weight | Usage                          |
|-------------|-------|--------|--------------------------------|
| Display     | 28px  | 700    | Page hero titles               |
| Heading 1   | 22px  | 700    | Section headings               |
| Heading 2   | 18px  | 600    | Card/modal titles              |
| Heading 3   | 15px  | 600    | Sub-section labels             |
| Body        | 14px  | 400    | Default body text              |
| Small       | 13px  | 400    | Secondary info, metadata       |
| Caption     | 12px  | 400    | Labels, hints, timestamps      |
| Micro       | 11px  | 500    | Badges, tags, nav counters     |

**Rules:**
- Never use font sizes outside this scale (no `font-size: 16.5px` etc.)
- Line heights: 1.2 for headings, 1.5 for body, 1.4 for UI labels
- Letter-spacing: –0.01em for headings, normal for body

---

## Spacing System
Base unit: **8px**. Every margin, padding, and gap must be a multiple of 8.

| Token  | Value | Common uses                        |
|--------|-------|------------------------------------|
| space-1 | 4px  | Inline gaps, tight padding         |
| space-2 | 8px  | Default item gap                   |
| space-3 | 12px | Form field gap, small padding      |
| space-4 | 16px | Card padding, section gap          |
| space-5 | 20px | Section margin                     |
| space-6 | 24px | Large card padding                 |
| space-8 | 32px | Page section separation            |
| space-12| 48px | Major section breaks               |

**Rules:**
- Avoid arbitrary values like `margin: 13px` or `padding: 7px`
- Use gap over margin for flex/grid children
- Consistent internal card padding: 20px or 24px (never mix)

---

## Color Tokens
Never use raw hex codes. Always reference CSS variables.

```css
/* Primary palette */
--accent: hsl(226, 84%, 62%)       /* Primary action blue */
--accent-hover: hsl(226, 84%, 55%) /* Hover state */

/* Status palette */
--green: hsl(142, 71%, 45%)
--amber: hsl(38, 92%, 50%)
--red: hsl(0, 72%, 51%)
--blue: hsl(213, 94%, 58%)
--purple: hsl(270, 72%, 62%)

/* Neutral palette */
--bg: hsl(220, 13%, 9%)            /* App background */
--bg-elevated: hsl(220, 11%, 13%)  /* Card/surface */
--bg-hover: hsl(220, 10%, 16%)     /* Hover surface */
--border: hsl(220, 8%, 20%)        /* Default border */
--border-focus: hsl(226, 84%, 62%) /* Focus ring */

/* Text palette */
--text: hsl(220, 14%, 94%)         /* Primary text */
--text-secondary: hsl(220, 10%, 65%)/* Secondary/metadata */
--text-muted: hsl(220, 8%, 44%)    /* Disabled/hints */
```

**Rules:**
- Never write `color: #3b82f6` — use `color: var(--accent)`
- Status indicators always use the semantic color for that state (green=success, amber=warning, red=error/danger)
- Avoid gradients unless for backgrounds — flat colors only for UI elements

---

## Component Patterns

### Buttons
```
Primary:    bg=accent, text=white, hover=accent-hover, tap=scale(0.97)
Secondary:  bg=bg-elevated, text=text, border=border, hover=bg-hover
Danger:     text=red on hover, bg=red/10 on hover
Icon:       24×24 touch target, no bg, hover=scale(1.15), tap=scale(0.9)
```
- Minimum touch target: 36px height for buttons, 32px for icon buttons
- Border-radius: 6px default, 4px for small, 8px for large
- Loading state: replace text with spinner, keep same width, `disabled` attr

### Cards
- Background: `var(--bg-elevated)`
- Border: `1px solid var(--border)`
- Border-radius: 10px
- Padding: 20px (default) or 24px (feature cards)
- Box-shadow: none by default, `0 4px 16px rgba(0,0,0,0.12)` on hover lift

### Form Inputs
- Height: 40px (`padding: 10px 12px`)
- Border: `1px solid var(--border)`, radius 6px
- Focus: `border-color: var(--accent)`, `box-shadow: 0 0 0 3px hsl(226 84% 62% / 0.18)`
- Error state: `border-color: var(--red)`, error text below in `var(--red)`
- Label: 13px, `var(--text-secondary)`, margin-bottom 6px

### Badges / Status Tags
```
Green  → badge-green  (active, paid, done, success)
Amber  → badge-amber  (pending, invoiced, warning)
Blue   → badge-blue   (in-progress, info)
Red    → badge-red    (overdue, danger, evidence)
Purple → badge-purple (admin, other)
```

### Tables
- Header: 11px uppercase, letter-spacing 0.06em, `var(--text-muted)`
- Row height: 48px minimum
- Row hover: `background: var(--bg-hover)` — use Framer Motion `whileHover`
- Action cell: always rightmost, `opacity: 0` at rest → `opacity: 1` on row hover

---

## Animation Rules (Framer Motion)

### Timing
- Fast micro (hover/tap): 150–200ms, `ease: [0.4, 0, 0.2, 1]`
- Standard enter: 280–380ms, `ease: [0.22, 1, 0.36, 1]` (ease-out-expo)
- Exit: 180ms, `ease: [0.4, 0, 1, 1]` (ease-in)

### Enter patterns
```
fadeUp:   { opacity: 0 → 1, y: 16 → 0 }   — page sections, cards
scaleIn:  { opacity: 0 → 1, scale: 0.96 }  — modals, dialogs
slideIn:  { opacity: 0 → 1, x: -12 → 0 }  — list items, drawers
```

### Stagger
- List items: `staggerChildren: 0.055s`
- Max stagger delay: cap at 0.3s (don't make item #8 wait 0.44s)
- Always use `AnimatePresence` for conditional renders (modals, dropdowns, toasts)

### Hover / Tap
```
Lift card:       whileHover={{ y: -4 }}
Scale button:    whileHover={{ scale: 1.03 }}, whileTap={{ scale: 0.97 }}
Scale icon btn:  whileHover={{ scale: 1.15 }}, whileTap={{ scale: 0.9 }}
Shift row/item:  whileHover={{ x: 4 }}
```

### Do NOT
- Animate color with Framer Motion — use CSS `transition: color 0.15s`
- Use `layout` prop on table rows (causes jank with many rows)
- Apply `AnimatePresence` inside `<tbody>` directly — wrap in `motion.tr`
- Bounce or spring animations in a professional/legal UI context

---

## Layout Principles

### Grid
- Dashboard stats: `repeat(4, 1fr)` → `repeat(2, 1fr)` at 768px
- Content grid: max-width 1400px, side padding 24px
- Sidebar: 220px fixed, content fills remainder

### Hierarchy rules
1. One primary action per view (e.g., "Add Client" button)
2. Destructive actions (Delete) always secondary — never the most prominent button
3. Empty states must explain the action, not just say "No data"
4. Loading: skeleton or spinner, not blank screen

### Avoid the "generic AI aesthetic"
- No glassmorphism (`backdrop-filter: blur`) unless intentional
- No gradient text
- No excessive rounded corners (>12px on cards looks toy-like)
- No heavy drop-shadows everywhere — shadows imply elevation, use sparingly
- No animation that serves no functional purpose
- Keep the UI dense enough to feel professional, not a marketing landing page
