# UWS Demo — UI & Drawer Design Rules

## Shared Components (all user types)
- **KPI strips**: always use `SummaryKpiStrip` (`src/components/common/SummaryKpiStrip.jsx`). Card height, padding, typography and icon tile are fixed; only the grid width/columns may change via `columnsClass`. For click-to-filter cards pass `onClick`, `selected`, `ring` on each card.
- **Filters bars**: always use `FilterBar` + `FilterSearchInput` (`src/components/common/FilterBar.jsx`); only `columnsClass` varies. Controls inside are `h-9` with 13px text (`SearchableSelect`, `CustomDatePicker`).
- **Tables**: use `DataTable` (`src/components/common/DataTable.jsx`) with a `columns` config (`key`, `header`, `width`, `variant`, `secondary`, `render`) and `ActiveStatusCell` for active/inactive switches. Every table carries `.uws-table` (`src/index.css`): same header (42px, mono 11px uppercase on primary), same fixed row height (60px) and fonts (13px primary / 11.5px secondary line); only column widths and `minWidth` vary. Cells hold at most two short lines; longer text truncates.
- **Status pills / badges**: every pill in the app is the same size: 24px tall (`h-6`), `px-2`, 11px bold uppercase, square corners. Use `StatusBadge` (`src/components/common/StatusBadge.jsx`; variants `success` / `warning` / `error` / `info` / `teal` / `purple` / `orange` / `primary` / `neutral`) or add the `.uws-pill` class (`src/index.css`) to a span and give it only colour (and optionally a fixed width). Never set a pill's own height, padding or font size (no `h-5`/`h-7`, `py-0.5`/`py-1`, `text-[10px]`). Pills, status boxes and messages use a **solid accent colour with white text in both light and dark mode** — no light tints (`bg-[#DCFCE7]`, `bg-[#FEE2E2]`, `bg-x/15`…) and no light gradients. Only exception: yellow (`#FACC15`) badges such as the PO number keep dark text.
- **Dates & times**: never print raw dates/times (`2026-08-23`, `15:06`, `.slice(0, 10)`, `toLocaleString`). Always use `formatDate` → `23-Aug-2026`, `formatTime` → `3:06 PM`, `formatDateTime(value, time?)` → `23-Aug-2026 3:06 PM` from `src/utils/dateFormat.js`. Store values unchanged (ISO / `YYYY-MM-DD` / `HH:MM`); format only when displaying.
- **Unfinished pages**: render `<UnderDevelopment title="…" />` (`src/components/common/UnderDevelopment.jsx`, illustration in `src/assets/under-development.png`) inside the page's `<main>`.
- **Leave guard** (multi-step forms / terminals): use `useLeaveGuard({ when, label, fallbackPath, allowPaths })` (`src/hooks/useLeaveGuard.jsx`) and render `{leaveGuard.dialog}`. It shows the centred warning modal on F5/Ctrl+R, browser Back and in-app links; use `leaveGuard.confirm({...})` for in-page actions (Start New, Go to…) and `leaveGuard.leaveTo(path)` / `allowLeave()` after a successful submit.
- **Buttons**: every text button is the same size — 36px tall (`h-9`), `px-4`, 13px semibold text, 16px icon. Use `Button` (`src/components/common/Button.jsx`, variants `create` / `primary` / `secondary` / `success` / `danger`) or the `uws-btn-primary` / `uws-btn-secondary` classes (also 36px). Never use other heights (h-7/h-8/h-10/h-11) for text buttons; only icon-only buttons have their own square/circle size.
- **Drawers**: always use `BaseDrawer` (`src/drawers/common/BaseDrawer.jsx`; module drawers live in `src/drawers/<module>/` (same names as `src/pages/`)), which implements the pattern below. Only `widthClass` may change (default `max-w-md`; wide multi-column drawers may use e.g. `max-w-3xl`).

## Slide-Over Drawers
Always reuse the existing slide-over drawer pattern (do not invent a new drawer layout):
- Render inside `createPortal(..., document.body)` and keep it mounted so CSS transitions animate smoothly in both directions (`translate-x-full` ↔ `translate-x-0`, `duration-300 ease-out`, backdrop `opacity-0` ↔ `opacity-100`).
- Use `<aside className="relative z-10 w-full max-w-md h-full bg-surface-bright border-l border-border-subtle shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ...">` (`max-w-md` for all single-column drawers).
- Header bar: `px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-2 shrink-0` with an `<Icon size={20}>` and `<h2 className="font-display text-title-md font-bold">`.
- Body & Footer: `flex-1 flex flex-col justify-between p-4 sm:p-5 overflow-y-auto` with footer `pt-4 border-t border-border-subtle flex items-center justify-end gap-2`.

## Form Input Labels
- All form input labels use small, bold, uppercase styling: `block text-label-sm uppercase font-bold text-ink-secondary mb-1.5`.

## Primary Creation Buttons
- Primary creation action buttons (e.g. **Create User**, **Start New Registration**, **Start New Re-entry**) use the orange gradient (`bg-gradient-to-r from-[#EA580C] to-[#F97316] text-white`) with sharp corners (`rounded-none`).

## Toggles & Destructive Actions
- Every status/permission/lock toggle and destructive action (e.g. **Reset Password**, **Delete**, **Active/Inactive**, **Lock/Unlock**) must open a confirmation/warning modal before applying.
