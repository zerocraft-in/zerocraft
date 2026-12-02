I now have complete coverage of the codebase. Let me compile the full audit report.

---

# ZEROCRAFT ADMIN — DEEP UI ARCHITECTURE & CUSTOM CSS MIGRATION AUDIT

**Status:** READ-ONLY audit. No files modified, created, deleted, or moved. No dependencies installed or removed.

---

## A. Executive Summary

The Zerocraft Admin app (`apps/admin`, Next.js 15, React 19, pnpm monorepo) is **partially migrated to Custom CSS**. The Auth UI, Workspace Shell (rail/topbar/frame), Workspace Picker, Overview/Stat cards, and Dropdown/UserMenu components are fully on Custom CSS using `styles/tokens.css` design tokens.

The remaining ~70% of the app — all Settings pages and components, Studio/Store overview/list pages, shared layout components (Sidebar, TopBar, PageHeader, PrimaryAction, EmptyState, CommandPalette), the DirtyBar, and the entire `@zerocraft/ui` shared package — still depend on **Tailwind CSS utility classes** via the `cn()` utility (which wraps `clsx` + `tailwind-merge`).

**Migration readiness:** Moderate. The Custom CSS foundation (tokens, base, components, auth, shell) is solid and well-documented. The Settings subsystem has the most Tailwind surface area and is the largest migration block. The `@zerocraft/ui` package is a cross-app dependency that also uses Tailwind — migrating it affects all apps in the monorepo, not just admin.

---

## B. Existing Design System (Verified from Source)

### CSS Architecture

The design system lives in `apps/admin/styles/`, imported via `styles/index.css` → `app/globals.css`. Import order:

1. `tokens.css` — design tokens (CSS variables)
2. `base.css` — reset, typography, scrollbar, focus styles
3. `components.css` — button, input, badge, card systems
4. `auth.css` — auth page styles
5. `user-menu.css` — avatar + account block
6. `workspace-shell.css` — rail (56px) + topbar (56px) + content
7. `workspace.css` — workspace picker
8. `dashboard.css` — legacy dashboard layout (sidebar, topbar, stats)
9. `overview.css` — overview page header + stat cards

### Design Token Inventory (`styles/tokens.css`)

**Light mode** (`:root`, `[data-theme="light"]`):

| Token                  | Value                        | Category |
| ---------------------- | ---------------------------- | -------- |
| `--bg`                 | `#ffffff`                    | Surface  |
| `--bg-secondary`       | `#f7f7f7`                    | Surface  |
| `--bg-card`            | `#ffffff`                    | Surface  |
| `--bg-hover`           | `#f0f0f0`                    | Surface  |
| `--border`             | `rgba(0, 0, 0, 0.09)`        | Border   |
| `--border-strong`      | `rgba(0, 0, 0, 0.14)`        | Border   |
| `--border-focus`       | `#0a0a0a`                    | Border   |
| `--text`               | `#0a0a0a`                    | Text     |
| `--text-secondary`     | `#737373`                    | Text     |
| `--text-muted`         | `#b5b5b5`                    | Text     |
| `--text-placeholder`   | `#a0a0a0`                    | Text     |
| `--accent`             | `#0a0a0a`                    | Accent   |
| `--accent-fg`          | `#ffffff`                    | Accent   |
| `--accent-hover`       | `#1f1f1f`                    | Accent   |
| `--input-bg`           | `#f0f0f0`                    | Input    |
| `--input-bg-hover`     | `#e8e8e8`                    | Input    |
| `--input-border`       | `transparent`                | Input    |
| `--input-focus-bg`     | `#ffffff`                    | Input    |
| `--input-focus-border` | `#ffffff12`                  | Input    |
| `--input-focus-ring`   | `#ffffff12`                  | Input    |
| `--danger`             | `#e5484d`                    | Error    |
| `--danger-bg`          | `rgba(229, 72, 77, 0.07)`    | Error    |
| `--danger-border`      | `rgba(229, 72, 77, 0.5)`     | Error    |
| `--danger-ring`        | `rgba(229, 72, 77, 0.12)`    | Error    |
| `--google-bg`          | `#0d0d0d`                    | Button   |
| `--google-fg`          | `#ffffff`                    | Button   |
| `--google-hover`       | `#262626`                    | Button   |
| `--r-xs`               | `4px`                        | Radius   |
| `--r-sm`               | `6px`                        | Radius   |
| `--r`                  | `8px`                        | Radius   |
| `--r-md`               | `10px`                       | Radius   |
| `--r-lg`               | `12px`                       | Radius   |
| `--r-xl`               | `16px`                       | Radius   |
| `--r-full`             | `9999px`                     | Radius   |
| `--shadow-xs`          | `0 1px 2px rgba(0,0,0,0.05)` | Shadow   |
| `--shadow-sm`          | `0 1px 3px rgba(0,0,0,0.08)` | Shadow   |
| `--shadow`             | `0 2px 8px rgba(0,0,0,0.08)` | Shadow   |

**Dark mode** (`[data-theme="dark"]`): Same tokens with dark values (`--bg: #0a0a0a`, `--text: #ededed`, etc.).

### Workspace Accents (Verified)

- **Studio**: `#5B4BE0` — defined in `styles/workspace.css` as `--ws-studio: #5b4be0`; also in `globals.css` as `--color-studio-500: #5b4be0`, `--color-studio-600: #493ac2`, `--color-studio-700: #3a2f99`
- **Store**: `#E2542C` — defined in `styles/workspace.css` as `--ws-store: #e2542c`; also in `globals.css` as `--color-store-500: #e2542c`, `--color-store-600: #c14522`, `--color-store-700: #99351a`

### Typography

- Font family: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif` (from `base.css`)
- Base font size: `14px`, line-height: `1.5`
- Headings: `font-weight: 600`, `line-height: 1.25`
- Font loaded via `next/font/google` Inter in `app/layout.tsx`
- `--font-mono`: `var(--font-jetbrains), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (from `globals.css`)
- `@zerocraft/ui/theme.css` defines `--font-sans` (Inter) and `--font-mono` as Tailwind-compatible CSS variables

### Spacing Scale

No explicit spacing scale in Custom CSS. Components use hardcoded pixel values (e.g., `padding: 20px`, `gap: 6px`, `height: 32px`). Tailwind components use arbitrary values like `px-5`, `py-4`, `gap-3`, etc.

### Border Radius

`--r-xs: 4px`, `--r-sm: 6px`, `--r: 8px`, `--r-md: 10px`, `--r-lg: 12px`, `--r-xl: 16px`, `--r-full: 9999px`

### Shadows

`--shadow-xs`, `--shadow-sm`, `--shadow` (light); darker variants in dark mode.

### Animations & Transitions

- `dirty-pulse` keyframe in `globals.css` (0% → 70%/100%, scale 1→2.2, opacity 0.55→0)
- Button transitions: `background-color 0.1s ease`, `color 0.1s ease`, `transform 0.08s ease`
- Input transitions: `background-color 0.1s ease`, `border-color 0.1s ease`, `box-shadow 0.1s ease`
- Rail pill: framer-motion spring (`stiffness: 520, damping: 40`)
- Dropdown: framer-motion (`duration: 0.16`, ease `[0.22, 1, 0.36, 1]`)
- Theme toggle: Alt+N keyboard shortcut; `data-theme` attribute on `<html>`
- Reduced motion: `@media (prefers-reduced-motion: reduce)` sets all animations/transitions to `0.01ms`

### Responsive Breakpoints (in Custom CSS)

- `workspace.css`: `@media (max-width: 760px)`
- `workspace-shell.css`: `@media (min-width: 1024px)`
- `dashboard.css`: `@media (max-width: 1024px)`, `@media (max-width: 640px)`
- `overview.css`: `@media (min-width: 640px)`, `@media (min-width: 1280px)`
- `base.css`: `@media (prefers-reduced-motion: reduce)`

### Component Style Patterns (Custom CSS)

**Buttons** (`components.css`): `.zc-btn` (base, h-32px, px-12, font-13px, fw-500, r-8px), `.zc-btn-primary` (accent bg), `.zc-btn-secondary` (input-bg bg), `.zc-btn-ghost` (transparent), `.zc-btn-danger` (danger bg), variants `.zc-btn-full`, `.zc-btn-sm`, `.zc-btn-icon`

**Inputs** (`components.css`): `.zc-input` (h-32px, px-10, font-13px, input-bg, transparent border, focus ring), `.zc-input--error`

**Badges** (`components.css`): `.zc-badge` (h-20px, px-7, r-full), `.zc-badge-default/success/warning/danger`

**Cards** (`components.css`): `.zc-card` (bg-card, border, r-lg, p-20)

---

## C. Reference UI Analysis

### Auth UI Reference (`app/auth/login/page.tsx`, `styles/auth.css`)

**Design language:** Framer-inspired, minimal. Centered card (max-width 300px), no border/shadow on card, gray input backgrounds at rest (never white), transparent borders that appear on focus, dark Google button in light mode / light Google button in dark mode.

**Page structure:**

1. `auth-root` — centered flex container, min-height 100dvh
2. `auth-card` — max-width 300px column
3. `auth-logo` — ZerocraftLogo
4. `auth-heading` — 20px, fw-600
5. `auth-subheading` — 20px, fw-400, text-secondary
6. Google button (`auth-google-btn`) — "Continue with Google", shows "Coming soon!" alert
7. OR divider (`auth-divider`)
8. Form (`auth-form`) — email input (`auth-input`), continue button (`auth-continue-btn`)
9. Steps: email → magic_link_sent (Check your email, Open Gmail link, Resend) → otp (6 boxes, auto-advance, auto-submit on complete)
10. Theme toggle (fixed top-right, `auth-theme-toggle`)
11. Back/Resend link buttons (`auth-link-btn`, `auth-ghost-btn`, `auth-primary-btn`)

**CSS naming convention:** `auth-*` prefix (`.auth-root`, `.auth-card`, `.auth-input`, `.auth-google-btn`, `.auth-continue-btn`, etc.)

**Form design:** Passwordless — email only. New users get magic link; existing users get 6-digit OTP. OTP boxes auto-focus next, auto-submit when complete. Error messages with `auth-error` class.

**Responsive:** `auth-root` uses `padding: 24px 16px`; `auth-card` max-width 300px, full width on mobile.

**Animations:** framer-motion `AnimatePresence` with `mode="wait"`, staggered fade/slide variants (`initial`, `animate`, `exit`), OTP box stagger delay (`i * 0.03`).

### Workspace Shell Reference

**Authoritative implementation:** `ShellChrome.tsx` + `WorkspaceRail.tsx` + `WorkspaceTopbar.tsx` + `workspace-shell.css` (used by `app/(shell)/layout.tsx`). `WorkspaceShell.tsx` is a **duplicate** (nearly identical logic, same classes) used by `WorkspaceFrame.tsx` — both derive workspace from `pathname.includes('/store')`.

**Layout architecture:**

- `.zc-shell` — flex, 100dvh, bg var(--bg)
- `.zc-shell__body` — flex-1 column, overflow hidden
- `.zc-shell__main` — flex-1, overflow-y auto
- `.zc-shell__content` — max-width 1240px, margin auto, padding 32px 24px (40px at 1024px+)

**Rail:** 56px width, 36px items, brand logo, nav items with sliding pill (framer-motion layoutId), workspace switcher (studio/store), CSS tooltips on hover (350ms delay)

**Topbar:** 56px height, breadcrumb crumbs, search button (hidden below 640px), notifications dropdown, UserMenu, CommandPalette (⌘K)

**Duplicate components:** `WorkspaceShell.tsx` vs `ShellChrome.tsx` — identical purpose, `WorkspaceShell` used by `WorkspaceFrame` (settings), `ShellChrome` used by `(shell)/layout` (studio/store). Both render `zc-shell`/`zc-rail`/`zc-topbar`.

**Workspace accents:** Rail and topbar use neutral colors; accent colors applied via `workspace-accent.ts` (`--color-studio-500` / `--color-store-500`) in `SettingsNavItem` active states and `SettingsSidebar` workspace switcher.

---

## D. Tailwind Dependency Inventory

### Critical: `@zerocraft/ui` package (cross-app dependency)

`packages/ui/package.json` depends on `tailwind-merge`, `clsx`, `class-variance-authority`. Every component uses Tailwind utility classes:

| File                                            | Tailwind Usage                                                                                 | Affected Elements                    | Risk                                                                          |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| `packages/ui/src/utils/cn.ts`                   | `twMerge(clsx(inputs))` — Tailwind merge utility                                               | N/A (utility)                        | **Critical** — `cn` is used by DirtyBar and potentially all shared components |
| `packages/ui/src/components/button/index.tsx`   | `cva` with Tailwind classes (`bg-zinc-900`, `hover:bg-zinc-800`, `flex`, `items-center`, etc.) | Button (all variants)                | High — shared component                                                       |
| `packages/ui/src/components/input/index.tsx`    | `bg-white`, `border-zinc-200`, `px-3`, `py-2`, `focus:ring-2`, etc.                            | Input, label, error text             | High                                                                          |
| `packages/ui/src/components/card/index.tsx`     | `rounded-xl border border-zinc-200 bg-white shadow-sm`                                         | Card, CardHeader, CardTitle, etc.    | High                                                                          |
| `packages/ui/src/components/badge/index.tsx`    | `cva` with `bg-zinc-900`, `text-white`, `rounded-full`, etc.                                   | Badge (all variants)                 | High                                                                          |
| `packages/ui/src/components/avatar/index.tsx`   | `bg-zinc-200`, `text-zinc-700`, `h-7 w-7`, etc.                                                | Avatar (3 sizes)                     | High                                                                          |
| `packages/ui/src/components/table/index.tsx`    | `w-full`, `overflow-auto`, `border-zinc-100`, `hover:bg-zinc-50`, `text-xs`, etc.              | Table (all parts)                    | High                                                                          |
| `packages/ui/src/components/select/index.tsx`   | `bg-white`, `border-zinc-200`, `focus:ring-2`, etc.                                            | Select                               | High                                                                          |
| `packages/ui/src/components/dropdown/index.tsx` | `bg-white`, `border-zinc-200`, `shadow-lg`, `w-48`, `z-50`, etc.                               | Dropdown                             | High                                                                          |
| `packages/ui/src/components/dialog/index.tsx`   | `fixed`, `inset-0`, `bg-black/40`, `bg-white`, `rounded-2xl`, `shadow-xl`, etc.                | Dialog                               | High                                                                          |
| `packages/ui/src/components/skeleton/index.tsx` | `animate-pulse`, `rounded-md`, `bg-zinc-100`                                                   | Skeleton                             | High                                                                          |
| `packages/ui/src/components/tabs/index.tsx`     | `flex`, `border-b`, `px-4`, `py-2.5`, `text-sm`, etc.                                          | Tabs                                 | High                                                                          |
| `packages/ui/src/components/textarea/index.tsx` | `bg-white`, `border-zinc-200`, `focus:ring-2`, etc.                                            | Textarea                             | High                                                                          |
| `packages/ui/src/theme.css`                     | `@theme { --font-sans, --font-mono }` + `@layer base`                                          | CSS variables for Tailwind utilities | Medium                                                                        |

### Admin app — Tailwind usage by file

| File                                                  | Tailwind Usage                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Approx. Affected Elements                                          | Risk                                          |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------- |
| `components/dirty/DirtyBar.tsx`                       | `cn('pointer-events-none fixed left-[calc(50%+28px)] top-[68px] z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-full bg-ink p-1 pl-3.5 shadow-[...] ring-1 ring-white/10 transition-[opacity,transform] duration-300 ease-out translate-y-0 opacity-100 -translate-y-2 opacity-0 ...')` + `bg-red-500`, `bg-white`, `bg-amber-400`, `text-red-300`, `text-white/90`, `text-ink`, `hover:bg-white/15`, etc.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | DirtyBar (1 floating pill, ~15 classes per element)                | **Critical** — uses `cn` from `@zerocraft/ui` |
| `components/layout/CommandPalette.tsx`                | `fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]`, `absolute inset-0 cursor-default bg-ink/25 backdrop-blur-[2px]`, `relative w-full max-w-[560px] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-zinc-900/10`, `flex items-center gap-3 border-b border-line px-4`, `h-12 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-zinc-400`, `rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-zinc-400`, `max-h-[320px] overflow-y-auto p-2`, `px-3 pb-1 pt-3 text-[11px] font-medium text-zinc-400`, `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[14px] transition-colors bg-paper text-ink text-zinc-600`, etc.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | CommandPalette dialog (~30 Tailwind classes)                       | High                                          |
| `components/layout/WorkspaceFrame.tsx`                | `flex h-dvh bg-[var(--bg)]`, `flex min-w-0 flex-1 flex-col overflow-hidden`, `mx-auto w-full max-w-[1240px] px-6 py-8 lg:px-10 lg:py-10`, `flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12`, `lg:sticky lg:top-0 lg:self-start`, `min-w-0 flex-1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | WorkspaceFrame wrapper                                             | Medium                                        |
| `components/layout/Sidebar.tsx`                       | `w-[220px] shrink-0 bg-[var(--bg)] border-r border-[var(--border)] flex flex-col`, `h-[56px] px-4 shrink-0 flex items-center gap-2`, `flex-1 py-4 shrink-0`, `border-t border-[var(--border)] p-3 shrink-0`, `flex items-center gap-2.5`, `h-6 w-6 shrink-0 rounded-full bg-[var(--bg-secondary)] ... text-[11px] font-medium`, `text-left text-[12px] text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors`, `flex items-center gap-2.5 h-[32px] px-2.5 rounded-lg text-[13px] font-medium transition-colors bg-[var(--bg-secondary)] text-[var(--text)] text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]`, `opacity-70 shrink-0`, `truncate`, `px-2.5 mb-1 mt-4 mt-0 text-[11px] font-semibold tracking-[0.05em] uppercase text-[var(--text-muted)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Sidebar (~25 classes)                                              | High                                          |
| `components/layout/TopBar.tsx`                        | `h-[56px] shrink-0 bg-[var(--bg)] border-b border-[var(--border)] px-5 flex items-center justify-between`, `flex items-center gap-3`, `text-[14px] font-semibold text-[var(--text)]`, `flex items-center gap-2`, `h-8 w-8 shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text)] transition-opacity hover:opacity-80`, `h-7 w-7 shrink-0 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[10px] font-medium text-[var(--text)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | TopBar (~15 classes)                                               | High                                          |
| `components/layout/PageHeader.tsx`                    | `flex flex-wrap items-start justify-between gap-4`, `text-[24px] font-semibold tracking-[-0.02em] text-ink`, `mt-1.5 text-[14px] text-zinc-500`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | PageHeader (~8 classes)                                            | Medium                                        |
| `components/layout/PrimaryAction.tsx`                 | `inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-[13px] font-medium bg-[var(--accent)] text-[var(--accent-fg)] transition-opacity hover:opacity-90`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | PrimaryAction (~10 classes)                                        | Medium                                        |
| `components/layout/EmptyState.tsx`                    | `rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] px-6 py-10 text-center`, `mx-auto flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--bg-secondary)] text-[var(--text-secondary)]`, `mt-4 text-[14px] font-medium text-[var(--text)]`, `mx-auto mt-2 max-w-[46ch] text-[13px] leading-relaxed text-[var(--text-secondary)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | EmptyState (~12 classes)                                           | Medium                                        |
| `components/layout/workspace-nav.ts`                  | No Tailwind (uses Phosphor icons + className strings from consumers)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | N/A                                                                | Low                                           |
| `components/settings/SettingsShell.tsx`               | No Tailwind directly (delegates to WorkspaceFrame)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | N/A                                                                | Low                                           |
| `components/settings/SettingsSidebar.tsx`             | `w-full shrink-0 lg:w-[212px]`, `mb-6 flex max-w-[260px] rounded-lg bg-zinc-100 p-0.5`, `flex flex-1 items-center justify-center gap-1.5 rounded-[7px] px-2 py-1.5 text-[12px] font-medium transition-colors bg-surface text-ink shadow-sm text-zinc-500 hover:text-ink`, `px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400`, `-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:block lg:space-y-0.5 lg:overflow-visible`, `mt-6 px-3 text-[11.5px] leading-relaxed text-zinc-400`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | SettingsSidebar (~20 classes)                                      | High                                          |
| `components/settings/SettingsNavItem.tsx`             | `flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${accentClass} bg-zinc-100 text-zinc-600 hover:bg-zinc-100 hover:text-ink`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | SettingsNavItem (~12 classes per item)                             | High                                          |
| `components/settings/SettingsForm.tsx`                | `min-w-0` (on fieldset)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | SettingsForm (1 class)                                             | Low                                           |
| `components/settings/SettingsField.tsx`               | `w-full`, `mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]`, `${inputClass} ${message ? 'border-[var(--danger)] ...' : ''} ${className ?? ''}`, `max-w-[520px] resize-y py-2.5 leading-relaxed`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | SettingsField, SettingsTextarea, SettingsSelect (~15 classes each) | High                                          |
| `components/settings/SettingsRow.tsx`                 | `flex flex-col gap-3 border-b border-[var(--border)] px-5 py-4 last:border-b-0 sm:flex-row sm:items-start sm:gap-6`, `sm:w-[210px] sm:shrink-0`, `text-[12px] font-medium leading-5 text-[var(--text-secondary)]`, `mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]`, `min-w-0 flex-1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | SettingsRow (~12 classes)                                          | High                                          |
| `components/settings/SettingsSection.tsx`             | `mb-10 last:mb-0`, `mb-4`, `text-[14px] font-semibold tracking-[-0.01em] text-[var(--text)]`, `mt-1 max-w-[62ch] text-[12px] leading-relaxed text-[var(--text-secondary)]`, `space-y-4`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | SettingsSection (~8 classes)                                       | High                                          |
| `components/settings/SettingsCard.tsx`                | `overflow-hidden rounded-[10px] border bg-[var(--bg-card)] border-[var(--border)] / border-[var(--danger)]`, `px-5 py-4 border-b border-[var(--border)] / border-[var(--danger)]`, `text-[13px] font-semibold text-[var(--text)] / text-[var(--danger)]`, `mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)] / text-[var(--danger)]/90`, `border-t border-[var(--border)] bg-[var(--bg-secondary)] px-5 py-3`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | SettingsCard (~15 classes)                                         | High                                          |
| `components/settings/SettingsSwitch.tsx`              | `flex items-start justify-between gap-6`, `min-w-0`, `text-[13px] font-medium leading-5 text-zinc-400 / text-ink`, `mt-1 text-[12.5px] leading-relaxed text-zinc-500`, `peer sr-only`, `relative mt-0.5 inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-900/15 peer-focus-visible:ring-offset-2 bg-ink / bg-zinc-200 cursor-not-allowed opacity-60`, `pointer-events-none absolute left-[2px] top-[2px] h-[16px] w-[16px] rounded-full bg-white shadow transition-transform translate-x-[16px]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | SettingsSwitch (~20 classes)                                       | High                                          |
| `components/settings/SettingsDangerZone.tsx`          | `h-[36px] rounded-[8px] bg-[var(--danger)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50`, `fixed inset-0 z-[70] flex items-center justify-center px-4`, `absolute inset-0 cursor-default bg-[var(--text)]/20 backdrop-blur-[2px]`, `relative w-full max-w-[440px] overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow)]`, `flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4`, `flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-[var(--danger)]`, `mt-2 h-[38px] w-full rounded-[8px] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 text-[13px] text-[var(--text)] outline-none transition-colors placeholder:[var(--text-muted)] focus:border-[var(--text)] focus:ring-1 focus:ring-[var(--text)]`, etc.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | SettingsDangerZone (~30 classes)                                   | High                                          |
| `components/settings/SettingsPageHeader.tsx`          | `mb-8`, `text-[20px] font-semibold tracking-[-0.02em] text-[var(--text)]`, `mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-[var(--text-secondary)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | SettingsPageHeader (~6 classes)                                    | Medium                                        |
| `components/settings/control-class.ts`                | `w-full max-w-[340px] rounded-[8px] border border-[var(--input-border)] bg-[var(--input-bg)] px-3 py-1.5 text-[13px] text-[var(--text)] outline-none transition-colors placeholder:[var(--text-muted)] focus:border-[var(--text)] focus:ring-1 focus:ring-[var(--text)] disabled:bg-[var(--bg-secondary)] disabled:text-[var(--text-muted)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | controlClass (shared by all SettingsField inputs)                  | **Critical** — used everywhere                |
| `components/settings/ColorField.tsx`                  | `w-full`, `flex items-center gap-3`, `h-[38px] w-[54px] shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-1`, `h-[38px] w-[120px] rounded-lg border border-line bg-surface px-3 font-mono text-[14px] uppercase text-ink outline-none transition-colors focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5 border-red-300`, `mt-1.5 text-[12.5px] leading-relaxed text-red-600`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | ColorField (~15 classes)                                           | High                                          |
| `components/settings/DangerAction.tsx`                | `flex flex-col items-end gap-1`, `h-[32px] rounded-lg border border-red-200 bg-surface px-3 text-[12.5px] font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50`, `max-w-[220px] text-right text-[12px] text-red-600`, `flex flex-col items-end gap-1`, `max-w-[220px] text-right text-[12px] text-zinc-500`, `flex items-center gap-1.5`, `h-[30px] rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `h-[30px] rounded-lg bg-red-600 px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-red-700`, `max-w-[220px] text-right text-[12px] text-red-600`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | DangerAction (~15 classes)                                         | High                                          |
| `components/settings/account/AvatarUploader.tsx`      | `flex flex-wrap items-center gap-4`, `flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-100 text-[18px] font-medium text-zinc-500`, `h-full w-full object-cover`, `flex flex-col gap-1`, `sr-only`, `flex items-center gap-2`, `inline-flex h-[36px] items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `max-w-[180px] truncate text-[12.5px] text-zinc-500`, `text-[12px] text-zinc-400`, `text-[12.5px] text-red-600`, `text-[12.5px] text-emerald-700`, `sr-only`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | AvatarUploader (~18 classes)                                       | High                                          |
| `components/settings/account/EmailCard.tsx`           | `inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-medium text-emerald-700`, `bg-amber-50 text-amber-700`, `flex flex-wrap items-center gap-3`, `text-[14px] text-ink`, `h-[32px] rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `text-[12.5px] text-red-600 / text-emerald-700`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | EmailCard (~12 classes)                                            | High                                          |
| `components/settings/account/MfaPanel.tsx`            | `flex flex-wrap items-center gap-3`, `h-[32px] rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `text-[12.5px] text-red-600 / text-emerald-700`, `space-y-4`, `rounded-lg border border-line bg-paper p-4`, `flex flex-col gap-4 sm:flex-row`, `h-[132px] w-[132px] shrink-0 rounded-lg border border-line bg-white p-2`, `min-w-0 flex-1`, `text-[13px] font-medium text-ink`, `mt-1 text-[12.5px] leading-relaxed text-zinc-500`, `break-all rounded-md border border-line bg-surface px-3 py-2 font-mono text-[12px] text-zinc-600`, `mt-4 flex flex-wrap items-end gap-3`, `h-[38px] w-[140px] rounded-lg border border-line bg-surface px-3 font-mono text-[14px] tracking-[0.2em] text-ink outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5`, `h-[38px] rounded-lg bg-ink px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90`, `mt-2 text-[12.5px] text-red-600 / text-emerald-700`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | MfaPanel (~25 classes)                                             | High                                          |
| `components/settings/account/PasswordCard.tsx`        | Delegates to SettingsForm/SettingsCard/SettingsRow/SettingsField                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | PasswordCard                                                       | Low (via children)                            |
| `components/settings/account/SessionsPanel.tsx`       | `flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-start sm:gap-6`, `flex min-w-0 flex-1 items-start gap-3`, `mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500`, `min-w-0`, `text-[13.5px] font-medium text-ink`, `ml-2 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600`, `mt-0.5 text-[12.5px] text-zinc-500`, `mt-1 text-[12.5px] text-red-600 / text-emerald-700`, `shrink-0`, `h-[32px] rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `flex flex-wrap items-center gap-3`, `h-[36px] rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `px-5 py-6 text-[13px] text-zinc-500`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | SessionsPanel (~20 classes)                                        | High                                          |
| `components/settings/members/InviteMemberForm.tsx`    | `space-y-4`, `grid gap-4 sm:grid-cols-2`, `max-w-[340px]`, `inline-flex h-[36px] items-center gap-2 rounded-lg bg-ink px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90`, `role="alert" text-[12.5px] leading-relaxed text-red-600`, `text-[12.5px] leading-relaxed text-emerald-700`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | InviteMemberForm (~10 classes)                                     | High                                          |
| `components/settings/members/MemberRoleSelect.tsx`    | `flex flex-col items-start gap-1`, `h-[32px] rounded-lg border border-line bg-surface px-2.5 text-[12.5px] text-ink outline-none transition-colors focus:border-zinc-400 disabled:bg-paper disabled:text-zinc-400`, `max-w-[220px] text-[12px] text-red-600`, `text-[12px] text-emerald-700`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | MemberRoleSelect (~8 classes)                                      | High                                          |
| `components/settings/store/ShippingMethodsEditor.tsx` | `space-y-4`, `rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-zinc-500`, `rounded-xl border border-line bg-surface p-4`, `mb-3 flex items-center justify-between gap-3`, `h-[36px] w-full max-w-[260px] rounded-lg border border-line bg-surface px-3 text-[13.5px] font-medium text-ink outline-none transition-colors placeholder:font-normal placeholder:text-zinc-400 focus:border-zinc-400 disabled:bg-paper`, `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600`, `mb-3 h-[36px] w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 disabled:bg-paper`, `flex flex-wrap items-end gap-4`, `mb-1.5 block text-[12.5px] font-medium text-zinc-600`, `h-[36px] w-[130px] rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors focus:border-zinc-400 disabled:bg-paper`, `h-[36px] w-[90px] rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors focus:border-zinc-400 disabled:bg-paper`, `flex items-center gap-2 text-[12.5px] text-zinc-600`, `h-4 w-4 rounded border-line text-ink accent-zinc-900`, `inline-flex h-[36px] items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`                                                                                                                                  | ShippingMethodsEditor (~20 classes)                                | High                                          |
| `components/settings/store/WarehousesPanel.tsx`       | `space-y-4`, `rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-zinc-500`, `rounded-xl border border-line bg-surface p-4`, `flex flex-wrap items-start justify-between gap-3`, `flex min-w-0 items-start gap-3`, `mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500`, `min-w-0`, `text-[13.5px] font-medium text-ink`, `ml-2 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 / bg-amber-50 text-amber-700`, `mt-0.5 text-[12.5px] text-zinc-500`, `flex shrink-0 items-center gap-2`, `inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[12.5px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `form flex flex-col items-end gap-1`, `h-[32px] rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `max-w-[220px] text-right text-[12px] text-red-600`, `flex flex-col items-end gap-1`, `max-w-[220px] text-right text-[12px] text-zinc-500`, `h-[30px] rounded-lg border border-line bg-surface px-2.5 text-[12px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink`, `h-[30px] rounded-lg bg-red-600 px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-red-700`, `max-w-[220px] text-right text-[12px] text-red-600`, `inline-flex h-[36px] items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-medium text-zinc-600 transition-colors hover:border-zinc-300 hover:text-ink` | WarehousesPanel (~25 classes)                                      | High                                          |
| `app/(shell)/studio/page.tsx`                         | `space-y-8`, `flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text)]`, `mt-1.5 text-[13px] text-[var(--text-secondary)]`, `grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4`, `rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-5`, `flex items-start justify-between gap-3`, `text-[12px] leading-tight text-[var(--text-secondary)]`, `shrink-0 text-[var(--text-secondary)]`, `mt-3 text-[24px] font-bold leading-none tracking-tight tabular-nums text-[var(--text)]`, `relative overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-6 text-[var(--text)]`, `pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(...)]`, `relative flex items-center gap-2.5`, `flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--bg-secondary)]`, `text-[14px] font-semibold tracking-tight text-[var(--text)]`, `relative mt-4 max-w-[56ch] text-[13px] leading-relaxed text-[var(--text-secondary)]`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | StudioOverviewPage (~20 classes)                                   | High                                          |
| `app/(shell)/store/page.tsx`                          | Uses `zc-page`, `zc-page__title`, `zc-page__lede`, `StatCards` — **already Custom CSS**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | StoreOverviewPage                                                  | Low (already migrated)                        |
| All settings route pages (`app/settings/*/page.tsx`)  | Delegates to Settings components which use Tailwind                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | All 14 settings pages                                              | High (via components)                         |
| All studio/store list pages                           | `space-y-8`, PageHeader, EmptyState, PrimaryAction                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | ~10 list pages                                                     | Medium                                        |

### `app/globals.css`

Contains `@import "tailwindcss";` — **this is a Tailwind directive**. Even though most admin components use Custom CSS, the globals.css still imports Tailwind, meaning Tailwind's CSS is bundled and available. This must be removed for 100% Custom CSS.

---

## E. Settings UI Audit — Page by Page

### Account Settings

**`/settings`** (`app/settings/page.tsx`): Account page. Uses SettingsShell, SettingsPageHeader, SettingsSection, SettingsCard, SettingsRow, SettingsForm, AvatarUploader, EmailCard, SessionsPanel, SettingsDangerZone. No direct Tailwind in the page file, but child components use Tailwind extensively.

**`/settings/sessions`** (`app/settings/sessions/page.tsx`): Uses SettingsPageHeader, SettingsSection, SessionsPanel. SessionsPanel uses Tailwind (border-line, bg-zinc-100, text-zinc-500, etc.).

**`/settings/security`** (`app/settings/security/page.tsx`): Uses SettingsPageHeader, SettingsSection, SettingsCard, SettingsRow, PasswordCard, MfaPanel. Inline Tailwind classes for status badges (`bg-emerald-50 text-emerald-700`, `bg-amber-50 text-amber-700`, `bg-zinc-100 text-zinc-600`). PasswordCard and MfaPanel use Tailwind.

**`/settings/notifications`** (`app/settings/notifications/page.tsx`): Uses SettingsPageHeader, SettingsSection, SettingsCard, SettingsRow, SettingsForm, SettingsSwitch. No direct Tailwind, but SettingsSwitch uses Tailwind.

### Studio Settings

**`/settings/studio/general`** (`app/settings/studio/general/page.tsx`): Studio general settings. Uses SettingsField, SettingsTextarea, SettingsSelect. No direct Tailwind.

**`/settings/studio/members`** (`app/settings/studio/members/page.tsx`): Studio members. Uses InviteMemberForm, MemberRoleSelect, DangerAction. Inline member list rows use Tailwind (`flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-6`, `bg-zinc-100 text-zinc-500`, `text-ink`, `text-zinc-400`, etc.).

**`/settings/studio/branding`** (`app/settings/studio/branding/page.tsx`): Studio branding. Uses ColorField. Inline styles for preview (`style={{ backgroundColor: settings.primaryColor }}`, `style={{ color: settings.primaryColor }}`). Tailwind classes on preview wrapper (`overflow-hidden rounded-xl border border-line bg-surface`, `flex flex-wrap items-center gap-6 px-5 py-6`, `h-12 w-auto object-contain`, `text-[20px] font-semibold tracking-[-0.02em]`, `mt-1 text-[12.5px] text-zinc-500`, `flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium text-white`, etc.).

**`/settings/studio/integrations`** (`app/settings/studio/integrations/page.tsx`): Studio integrations. Uses SettingsField with `className="font-mono"`. Amber warning box uses Tailwind (`rounded-xl border border-amber-200 bg-amber-50/60 px-5 py-4`, `text-amber-600`, `text-amber-900`, `text-amber-800/90`, `text-amber-800/80`).

### Store Settings

**`/settings/store/general`** (`app/settings/store/general/page.tsx`): Store general. Same pattern as studio general.

**`/settings/store/members`** (`app/settings/store/members/page.tsx`): Store members. Same pattern as studio members + Tailwind inline classes.

**`/settings/store/warehouses`** (`app/settings/store/warehouses/page.tsx`): Store warehouses. Uses WarehousesPanel (heavy Tailwind).

**`/settings/store/inventory`** (`app/settings/store/inventory/page.tsx`): Store inventory. Uses SettingsField, SettingsSwitch. Inline product list rows use Tailwind (`flex items-center justify-between gap-4 border-b border-line px-5 py-4 last:border-b-0`, `bg-amber-50 px-2 py-0.5 text-[12px] font-medium text-amber-700`).

**`/settings/store/payments`** (`app/settings/store/payments/page.tsx`): Store payments. Uses SettingsSwitch, SettingsField.

**`/settings/store/shipping`** (`app/settings/store/shipping/page.tsx`): Store shipping. Uses ShippingMethodsEditor (heavy Tailwind).

**`/settings/store/integrations`** (`app/settings/store/integrations/page.tsx`): Store integrations. Same pattern as studio integrations + amber warning box.

### Shared Settings Components (all need Custom CSS conversion)

| Component             | Tailwind Dependency                      | Priority |
| --------------------- | ---------------------------------------- | -------- |
| SettingsSidebar       | High (workspace switcher, nav layout)    | High     |
| SettingsNavItem       | High (active states, accent colors)      | High     |
| SettingsForm          | Low (`min-w-0` only)                     | Low      |
| SettingsField         | High (inputClass via control-class.ts)   | Critical |
| SettingsRow           | High (flex layout, responsive)           | High     |
| SettingsSection       | High (spacing, typography)               | High     |
| SettingsCard          | High (borders, background, danger tone)  | High     |
| SettingsSwitch        | High (peer checkbox, track/knob styling) | High     |
| SettingsDangerZone    | High (dialog, confirmation, buttons)     | High     |
| SettingsPageHeader    | Medium (heading, description spacing)    | Medium   |
| control-class.ts      | Critical (shared input base class)       | Critical |
| ColorField            | High (color picker inputs)               | High     |
| DangerAction          | High (confirm buttons, red states)       | High     |
| AvatarUploader        | High (avatar circle, buttons, messages)  | High     |
| EmailCard             | High (badges, buttons, messages)         | High     |
| MfaPanel              | High (QR card, inputs, buttons)          | High     |
| PasswordCard          | Low (delegates to children)              | Low      |
| SessionsPanel         | High (session rows, buttons)             | High     |
| InviteMemberForm      | High (grid, buttons, messages)           | High     |
| MemberRoleSelect      | High (select styling)                    | High     |
| ShippingMethodsEditor | High (method cards, inputs, checkboxes)  | High     |
| WarehousesPanel       | High (warehouse cards, forms, buttons)   | High     |

### Visual Inconsistencies

1. **Two input systems**: `components.css` defines `.zc-input` (Custom CSS), but `control-class.ts` and `SettingsField.tsx` use Tailwind classes that don't match `.zc-input` exactly (different padding, border, focus styles).
2. **Two button systems**: `components.css` defines `.zc-btn-*` (Custom CSS), but settings pages use inline Tailwind classes (`bg-ink`, `text-white`, `border-zinc-100`, etc.) and `@zerocraft/ui` Button uses `bg-zinc-900 text-white`.
3. **Color system mixing**: Custom CSS uses `var(--text)`, `var(--text-secondary)`, `var(--text-muted)`, `var(--danger)`. Tailwind usage hardcodes `text-zinc-500`, `text-zinc-600`, `text-zinc-400`, `text-red-600`, `text-emerald-700`, `bg-zinc-100`, `bg-zinc-200`, `bg-amber-50`, `bg-emerald-50`, `border-zinc-200`, `border-line`, `bg-surface`, `bg-paper`, `text-ink` — many of which are NOT defined in `tokens.css` (e.g., `zinc-*`, `amber-*`, `emerald-*`, `ink`, `surface`, `paper`, `border-line` are not Custom CSS variables).
4. **Two card systems**: `.zc-card` (Custom CSS, p-20, r-lg) vs inline Tailwind (`rounded-xl border border-line bg-surface p-4` or `p-5`).

---

## F. Dashboard and Workspace UI Audit — Page by Page

### Workspace Picker (`/`)

**`app/page.tsx`**: Uses WorkspacePicker (Custom CSS — `ws-root`, `ws-card`, `ws-card--studio`, `ws-card--store`). ✅ Already converted.

### Studio Overview (`/studio`)

**`app/(shell)/studio/page.tsx`**: Uses Tailwind classes directly (`space-y-8`, `flex items-center gap-2.5`, `grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4`, `rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-5`, etc.). Mixes Tailwind layout with Custom CSS variables for colors. ❌ Needs conversion.

### Store Overview (`/store`)

**`app/(shell)/store/page.tsx`**: Uses Custom CSS (`zc-page`, `zc-page__title`, `zc-page__lede`, `StatCards` with `zc-stat` classes). ✅ Already converted.

### Studio List Pages (all use Tailwind)

- `/studio/clients` — `space-y-8`, PageHeader, EmptyState, PrimaryAction (Tailwind)
- `/studio/clients/[id]` — file not found (may not exist yet)
- `/studio/blog` — `space-y-8`, PageHeader, EmptyState, PrimaryAction (Tailwind)
- `/studio/blog/[id]` — file not found
- `/studio/support` — `space-y-8`, PageHeader, EmptyState (Tailwind)
- `/studio/support/[id]` — file not found
- `/studio/invoices` — `space-y-8`, PageHeader, EmptyState, PrimaryAction (Tailwind)
- `/studio/invoices/[id]` — file not found
- `/studio/team` — `space-y-8`, PageHeader, EmptyState, PrimaryAction (Tailwind)
- `/studio/templates` — `space-y-8`, PageHeader, EmptyState (Tailwind)
- `/studio/templates/[id]` — file not found

### Store List Pages (all use Tailwind)

- `/store/products` — `space-y-8`, PageHeader, EmptyState, PrimaryAction (Tailwind)
- `/store/products/[id]` — file not found
- `/store/orders` — `space-y-8`, PageHeader, EmptyState (Tailwind)
- `/store/orders/[id]` — file not found
- `/store/inventory` — `space-y-8`, PageHeader, EmptyState (Tailwind)
- `/store/customers` — `space-y-8`, PageHeader, EmptyState (Tailwind)
- `/store/customers/[id]` — file not found

### Common Issues Across List Pages

1. All use `space-y-8` Tailwind class for layout spacing
2. All use `PageHeader` component which uses Tailwind classes
3. All use `EmptyState` component which uses Tailwind classes
4. Some use `PrimaryAction` which uses Tailwind classes
5. All mix Tailwind layout classes with Custom CSS color variables (`text-[var(--text)]`, `border-[var(--border)]`, etc.)
6. No loading states, no error states, no empty state variants beyond the basic EmptyState
7. No table components used anywhere (list pages are empty states only)

---

## G. Component Reusability Audit

### Already Shared Components (Custom CSS)

| Component            | File                                                                    | Status                                 |
| -------------------- | ----------------------------------------------------------------------- | -------------------------------------- |
| ZerocraftLogo        | `components/ui/ZerocraftLogo.tsx`, `components/brand/ZerocraftLogo.tsx` | ✅ Custom CSS (svg, currentColor)      |
| BrandMark            | `components/brand/BrandMark.tsx`                                        | ✅ Custom CSS (svg, currentColor)      |
| Dropdown             | `components/ui/dropdown/dropdown.tsx` + `dropdown.css`                  | ✅ Custom CSS                          |
| UserMenu             | `components/ui/UserMenu.tsx` + `user-menu.css`                          | ✅ Custom CSS                          |
| ThemeProvider/Toggle | `components/theme/`                                                     | ✅ Custom CSS (data-theme)             |
| WorkspaceRail        | `components/layout/WorkspaceRail.tsx` + `workspace-shell.css`           | ✅ Custom CSS                          |
| WorkspaceTopbar      | `components/layout/WorkspaceTopbar.tsx` + `workspace-shell.css`         | ✅ Custom CSS                          |
| WorkspaceFrame       | `components/layout/WorkspaceFrame.tsx`                                  | ⚠️ Mixed (Tailwind classes on wrapper) |
| ShellChrome          | `app/(shell)/ShellChrome.tsx` + `workspace-shell.css`                   | ✅ Custom CSS                          |
| WorkspacePicker      | `components/workspace/WorkspacePicker.tsx` + `workspace.css`            | ✅ Custom CSS                          |
| StatCards            | `components/store/StatCards.tsx` + `overview.css`                       | ✅ Custom CSS                          |
| DirtyProvider/Bar    | `components/dirty/`                                                     | ❌ DirtyBar uses Tailwind via `cn`     |
| CommandPalette       | `components/layout/CommandPalette.tsx`                                  | ❌ Heavy Tailwind                      |

### Settings Components (need migration)

| Component             | File                                                  | Tailwind?              |
| --------------------- | ----------------------------------------------------- | ---------------------- |
| SettingsShell         | `components/settings/SettingsShell.tsx`               | No (delegates)         |
| SettingsSidebar       | `components/settings/SettingsSidebar.tsx`             | Yes                    |
| SettingsNavItem       | `components/settings/SettingsNavItem.tsx`             | Yes                    |
| SettingsForm          | `components/settings/SettingsForm.tsx`                | Minimal (`min-w-0`)    |
| SettingsField         | `components/settings/SettingsField.tsx`               | Yes (via controlClass) |
| SettingsRow           | `components/settings/SettingsRow.tsx`                 | Yes                    |
| SettingsSection       | `components/settings/SettingsSection.tsx`             | Yes                    |
| SettingsCard          | `components/settings/SettingsCard.tsx`                | Yes                    |
| SettingsSwitch        | `components/settings/SettingsSwitch.tsx`              | Yes                    |
| SettingsDangerZone    | `components/settings/SettingsDangerZone.tsx`          | Yes                    |
| SettingsPageHeader    | `components/settings/SettingsPageHeader.tsx`          | Yes                    |
| ColorField            | `components/settings/ColorField.tsx`                  | Yes                    |
| DangerAction          | `components/settings/DangerAction.tsx`                | Yes                    |
| AvatarUploader        | `components/settings/account/AvatarUploader.tsx`      | Yes                    |
| EmailCard             | `components/settings/account/EmailCard.tsx`           | Yes                    |
| MfaPanel              | `components/settings/account/MfaPanel.tsx`            | Yes                    |
| PasswordCard          | `components/settings/account/PasswordCard.tsx`        | No (delegates)         |
| SessionsPanel         | `components/settings/account/SessionsPanel.tsx`       | Yes                    |
| InviteMemberForm      | `components/settings/members/InviteMemberForm.tsx`    | Yes                    |
| MemberRoleSelect      | `components/settings/members/MemberRoleSelect.tsx`    | Yes                    |
| ShippingMethodsEditor | `components/settings/store/ShippingMethodsEditor.tsx` | Yes                    |
| WarehousesPanel       | `components/settings/store/WarehousesPanel.tsx`       | Yes                    |

### Duplication Issues

1. **Two logo components**: `components/ui/ZerocraftLogo.tsx` and `components/brand/ZerocraftLogo.tsx` — identical code.
2. **Two shell implementations**: `ShellChrome.tsx` (used by `(shell)/layout`) and `WorkspaceShell.tsx` (used by `WorkspaceFrame`) — nearly identical.
3. **Two input systems**: `.zc-input` (components.css) vs `control-class.ts`/SettingsField Tailwind classes.
4. **Two button systems**: `.zc-btn-*` (components.css) vs inline Tailwind in settings vs `@zerocraft/ui` Button.
5. **Two card systems**: `.zc-card` (components.css) vs inline Tailwind in settings pages.
6. **Sidebar duplication**: `components/layout/Sidebar.tsx` (220px, custom CSS variables) vs `WorkspaceRail.tsx` (56px, custom CSS) — different designs for different contexts, but both exist.

### Recommended Global Components (based on existing conventions)

From the Custom CSS foundation, these should be the shared component set:

- **Button**: `.zc-btn` + `.zc-btn-primary/secondary/ghost/danger` (components.css)
- **Input**: `.zc-input` + `.zc-input--error` (components.css)
- **Badge**: `.zc-badge` + variants (components.css)
- **Card**: `.zc-card` (components.css)
- **Avatar**: `.zc-avatar` + `.zc-avatar--lg` (user-menu.css)
- **Dropdown**: `.zc-dropdown` + `.zc-dropdown__panel` + `.zc-dropdown__item` (dropdown.css)
- **Shell**: `.zc-shell` + `.zc-rail` + `.zc-topbar` (workspace-shell.css)
- **Page**: `.zc-page` + `.zc-stats` + `.zc-stat` (overview.css)
- **Form row**: SettingsRow pattern (flex-col → flex-row responsive)

Missing from Custom CSS foundation: switch, select, textarea, dialog/modal, table, tabs, toast, skeleton, empty state variants, page header variants.

---

## H. CSS Architecture Blueprint (Proposed, Read-Only)

Following existing Custom CSS conventions, no new frameworks:

### Layer 1: Design Tokens (already exists)

`styles/tokens.css` — keep as-is. Add missing tokens needed by settings:

- `--surface`, `--paper`, `--ink` (referenced in Tailwind but not in tokens.css — currently `bg-surface`, `bg-paper`, `text-ink` are NOT defined in tokens.css; they appear in Tailwind class names like `bg-surface` which would resolve to nothing in pure Custom CSS)

**Gap identified:** Tailwind class names `bg-surface`, `bg-paper`, `text-ink`, `border-line`, `zinc-*`, `amber-*`, `emerald-*`, `red-*` are used throughout settings components but are NOT defined as CSS variables in `tokens.css`. These must be added to tokens.css before migration.

### Layer 2: Base (already exists)

`styles/base.css` — keep as-is.

### Layer 3: Shared Components (already exists, extend)

`styles/components.css` — extend with:

- Switch styles (`.zc-switch`, `.zc-switch__track`, `.zc-switch__knob`)
- Select styles (`.zc-select`)
- Textarea styles (`.zc-textarea`)
- Dialog styles (`.zc-dialog`, `.zc-dialog__overlay`, `.zc-dialog__panel`)
- Table styles (`.zc-table`, `.zc-table__row`, etc.)
- Tabs styles (`.zc-tabs`, `.zc-tabs__trigger`)
- Toast/skeleton styles

### Layer 4: Page Layouts

- `styles/overview.css` — keep (zc-page, zc-stats)
- `styles/dashboard.css` — keep (legacy, may be superseded)
- New: `styles/settings.css` — settings-specific layout (SettingsRow, SettingsSection, SettingsCard, SettingsSwitch, SettingsForm container)

### Layer 5: Feature Styles (already exist)

- `styles/auth.css` — keep
- `styles/user-menu.css` — keep
- `styles/workspace-shell.css` — keep
- `styles/workspace.css` — keep

### Theme Support

- `data-theme="light"` / `data-theme="dark"` on `<html>` — already works via ThemeProvider
- Theme script inlined in `app/layout.tsx` — already prevents flash
- `tokens.css` has complete dark mode overrides — already works

### Responsive

- Existing breakpoints: 640px, 760px, 1024px, 1280px — follow existing pattern in `overview.css` and `workspace.css`

---

## I. Migration Roadmap (Safe, Independent Phases)

### Phase 1: Foundation — Add Missing Tokens (Zero Risk)

- Add `--surface`, `--paper`, `--ink`, `--line` (border-line) to `tokens.css` light/dark
- These are referenced by Tailwind class names (`bg-surface`, `bg-paper`, `text-ink`, `border-line`) but don't exist as CSS variables
- No behavior change — just variable definitions

### Phase 2: `@zerocraft/ui` Package — Convert `cn` and Components

- **`packages/ui/src/utils/cn.ts`**: Replace `twMerge(clsx(inputs))` with a simple class join utility (remove `tailwind-merge` dependency)
- Convert each component from Tailwind `cva`/Tailwind classes to Custom CSS classes using `tokens.css` variables
- Components: Button, Input, Card, Badge, Avatar, Table, Select, Dropdown, Dialog, Skeleton, Tabs, Textarea
- **Risk: High** — this package is shared across all apps (admin, store, web). Changes affect all apps.

### Phase 3: DirtyBar (Critical, Isolated)

- `components/dirty/DirtyBar.tsx`: Replace `cn(...)` Tailwind classes with Custom CSS classes
- Add `.zc-dirty-bar`, `.zc-dirty-bar__dot`, `.zc-dirty-bar__text`, `.zc-dirty-bar__button` to `components.css` or new `styles/dirty.css`
- **Risk: Medium** — only used in admin, but is a floating global UI element

### Phase 4: Settings Components (Largest Block)

Convert in order of dependency:

1. `control-class.ts` → Custom CSS `.zc-settings-input`
2. `SettingsField.tsx` → use `.zc-settings-input` + `.zc-settings-field`
3. `SettingsRow.tsx` → Custom CSS `.zc-settings-row`
4. `SettingsSection.tsx` → Custom CSS `.zc-settings-section`
5. `SettingsCard.tsx` → Custom CSS `.zc-settings-card`
6. `SettingsSwitch.tsx` → Custom CSS `.zc-switch`
7. `SettingsNavItem.tsx` → Custom CSS `.zc-settings-nav-item`
8. `SettingsSidebar.tsx` → Custom CSS `.zc-settings-sidebar`
9. `SettingsDangerZone.tsx` → Custom CSS `.zc-danger-zone`
10. `SettingsPageHeader.tsx` → Custom CSS `.zc-settings-page-header`
11. `ColorField.tsx` → Custom CSS `.zc-color-field`
12. `DangerAction.tsx` → Custom CSS `.zc-danger-action`
13. Account sub-components (AvatarUploader, EmailCard, MfaPanel, PasswordCard, SessionsPanel)
14. Members sub-components (InviteMemberForm, MemberRoleSelect)
15. Store sub-components (ShippingMethodsEditor, WarehousesPanel)

### Phase 5: Settings Route Pages

All 14 settings pages — these use Settings components (no direct Tailwind in page files), so they become clean once Phase 4 is done.

### Phase 6: Shared Layout Components

- `components/layout/WorkspaceFrame.tsx` — replace Tailwind classes with Custom CSS
- `components/layout/Sidebar.tsx` — replace Tailwind classes
- `components/layout/TopBar.tsx` — replace Tailwind classes
- `components/layout/PageHeader.tsx` — replace Tailwind classes
- `components/layout/PrimaryAction.tsx` — replace Tailwind classes
- `components/layout/EmptyState.tsx` — replace Tailwind classes
- `components/layout/CommandPalette.tsx` — replace Tailwind classes

### Phase 7: Studio/Store List Pages

- All list pages (`/studio/clients`, `/studio/blog`, `/studio/support`, `/studio/invoices`, `/studio/team`, `/studio/templates`, `/store/products`, `/store/orders`, `/store/inventory`, `/store/customers`) — replace `space-y-8` etc. with Custom CSS
- Add missing `[id]` detail pages if needed

### Phase 8: Studio Overview

- `app/(shell)/studio/page.tsx` — replace Tailwind grid/layout classes

### Phase 9: Remove Tailwind

- Remove `@import "tailwindcss"` from `app/globals.css`
- Remove `@zerocraft/ui/theme.css` import from `app/globals.css` (or convert to pure CSS variables)
- Remove `tailwindcss`, `@tailwindcss/postcss`, `postcss.config.mjs` if no other app needs them
- Remove `tailwind-merge`, `clsx`, `class-variance-authority` from `@zerocraft/ui` if no longer used

---

## J. File-by-File Implementation Plan

| #   | File                                                  | Required Changes                                                            | Dependencies                     | Risk                          |
| --- | ----------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------- | ----------------------------- |
| 1   | `styles/tokens.css`                                   | Add `--surface`, `--paper`, `--ink`, `--line` tokens (light + dark)         | None                             | Low                           |
| 2   | `styles/components.css`                               | Add switch, select, textarea, dialog, table, tabs, dirty-bar styles         | tokens.css                       | Low                           |
| 3   | `styles/settings.css` (new)                           | SettingsRow, SettingsSection, SettingsCard, SettingsSwitch container styles | tokens.css, components.css       | Low                           |
| 4   | `packages/ui/src/utils/cn.ts`                         | Replace twMerge+clsx with simple class join                                 | None                             | High (shared pkg)             |
| 5   | `packages/ui/src/components/button/index.tsx`         | Replace cva+Tailwind with Custom CSS classes                                | tokens.css                       | High (shared pkg)             |
| 6   | `packages/ui/src/components/input/index.tsx`          | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 7   | `packages/ui/src/components/card/index.tsx`           | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 8   | `packages/ui/src/components/badge/index.tsx`          | Replace cva+Tailwind with Custom CSS classes                                | tokens.css                       | High (shared pkg)             |
| 9   | `packages/ui/src/components/avatar/index.tsx`         | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 10  | `packages/ui/src/components/table/index.tsx`          | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 11  | `packages/ui/src/components/select/index.tsx`         | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 12  | `packages/ui/src/components/dropdown/index.tsx`       | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 13  | `packages/ui/src/components/dialog/index.tsx`         | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 14  | `packages/ui/src/components/skeleton/index.tsx`       | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 15  | `packages/ui/src/components/tabs/index.tsx`           | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 16  | `packages/ui/src/components/textarea/index.tsx`       | Replace Tailwind with Custom CSS classes                                    | tokens.css                       | High (shared pkg)             |
| 17  | `packages/ui/src/theme.css`                           | Convert @theme to pure CSS variables or remove import                       | None                             | Medium (shared pkg)           |
| 18  | `components/dirty/DirtyBar.tsx`                       | Replace cn() Tailwind classes with Custom CSS classes                       | components.css                   | Medium                        |
| 19  | `components/settings/control-class.ts`                | Replace Tailwind string with Custom CSS class reference                     | components.css                   | Critical (used by all fields) |
| 20  | `components/settings/SettingsField.tsx`               | Replace Tailwind classes with Custom CSS classes                            | control-class.ts, components.css | High                          |
| 21  | `components/settings/SettingsRow.tsx`                 | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 22  | `components/settings/SettingsSection.tsx`             | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 23  | `components/settings/SettingsCard.tsx`                | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 24  | `components/settings/SettingsSwitch.tsx`              | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 25  | `components/settings/SettingsNavItem.tsx`             | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 26  | `components/settings/SettingsSidebar.tsx`             | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 27  | `components/settings/SettingsDangerZone.tsx`          | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 28  | `components/settings/SettingsPageHeader.tsx`          | Replace Tailwind classes with Custom CSS classes                            | components.css                   | Medium                        |
| 29  | `components/settings/ColorField.tsx`                  | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 30  | `components/settings/DangerAction.tsx`                | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 31  | `components/settings/account/AvatarUploader.tsx`      | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 32  | `components/settings/account/EmailCard.tsx`           | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 33  | `components/settings/account/MfaPanel.tsx`            | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 34  | `components/settings/account/SessionsPanel.tsx`       | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 35  | `components/settings/account/PasswordCard.tsx`        | Verify no direct Tailwind (delegates)                                       | —                                | Low                           |
| 36  | `components/settings/members/InviteMemberForm.tsx`    | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 37  | `components/settings/members/MemberRoleSelect.tsx`    | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 38  | `components/settings/store/ShippingMethodsEditor.tsx` | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 39  | `components/settings/store/WarehousesPanel.tsx`       | Replace Tailwind classes with Custom CSS classes                            | components.css                   | High                          |
| 40  | `components/layout/WorkspaceFrame.tsx`                | Replace Tailwind classes with Custom CSS classes                            | workspace-shell.css              | Medium                        |
| 41  | `components/layout/Sidebar.tsx`                       | Replace Tailwind classes with Custom CSS classes                            | workspace-shell.css              | Medium                        |
| 42  | `components/layout/TopBar.tsx`                        | Replace Tailwind classes with Custom CSS classes                            | workspace-shell.css              | Medium                        |
| 43  | `components/layout/PageHeader.tsx`                    | Replace Tailwind classes with Custom CSS classes                            | components.css                   | Medium                        |
| 44  | `components/layout/PrimaryAction.tsx`                 | Replace Tailwind classes with Custom CSS classes                            | components.css                   | Medium                        |
| 45  | `components/layout/EmptyState.tsx`                    | Replace Tailwind classes with Custom CSS classes                            | components.css                   | Medium                        |
| 46  | `components/layout/CommandPalette.tsx`                | Replace Tailwind classes with Custom CSS classes                            | dropdown.css, components.css     | High                          |
| 47  | `app/(shell)/studio/page.tsx`                         | Replace Tailwind grid/layout classes with Custom CSS                        | overview.css, components.css     | Medium                        |
| 48  | `app/(shell)/store/customers/page.tsx`                | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 49  | `app/(shell)/store/orders/page.tsx`                   | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 50  | `app/(shell)/store/products/page.tsx`                 | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 51  | `app/(shell)/studio/clients/page.tsx`                 | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 52  | `app/(shell)/studio/blog/page.tsx`                    | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 53  | `app/(shell)/studio/invoices/page.tsx`                | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 54  | `app/(shell)/studio/support/page.tsx`                 | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 55  | `app/(shell)/studio/team/page.tsx`                    | Replace Tailwind classes                                                    | overview.css                     | Low                           |
| 56  | `app/globals.css`                                     | Remove `@import "tailwindcss"` and `@import "@zerocraft/ui/theme.css"`      | None                             | Medium                        |

---

## K. Risk Assessment

### 1. Missing CSS Variables (High Risk)

Tailwind class names like `bg-surface`, `bg-paper`, `text-ink`, `border-line`, `zinc-*`, `amber-*`, `emerald-*` are used throughout settings components but are **NOT defined** in `styles/tokens.css`. If Tailwind is removed without adding these variables, the app will lose all color/styling for those elements. **Must add to tokens.css first (Phase 1).**

### 2. `@zerocraft/ui` Is a Shared Package (High Risk)

The `@zerocraft/ui` package is used by all apps in the monorepo (admin, store, web). Converting it from Tailwind to Custom CSS affects all apps, not just admin. Coordination needed across apps.

### 3. Theme Regression (Medium Risk)

Theme switching uses `data-theme` on `<html>` and `localStorage`. The inline `themeScript` in `app/layout.tsx` sets the theme before first paint. All Custom CSS tokens have dark mode overrides. As long as migration uses `var(--*)` tokens, theme support is preserved.

### 4. Responsive Behavior (Medium Risk)

Tailwind's responsive prefixes (`sm:`, `lg:`, `xl:`) are used in SettingsRow (`sm:flex-row`), SettingsSidebar (`lg:block`, `lg:space-y-0.5`), StudioOverviewPage (`sm:grid-cols-2`, `xl:grid-cols-4`), and overview.css (`@media (min-width: 640px)`, etc.). Migration must reproduce these with CSS media queries.

### 5. Form Validation States (Medium Risk)

Error states use `border-red-300`, `text-red-600`, `bg-red-50`, `focus:ring-red-400` — none of these exist as CSS variables. Must map to `--danger`, `--danger-border`, `--danger-bg`, `--danger-ring` from tokens.css.

### 6. Duplicate Shell Components (Low Risk)

`ShellChrome.tsx` and `WorkspaceShell.tsx` are nearly identical. During migration, consolidate to one implementation to avoid maintaining two sets of Custom CSS.

### 7. `[id]` Detail Pages Missing (Low Risk)

The dynamic route files (`[id]/page.tsx`) listed by glob were not found on disk. Detail pages for clients, blog, support, invoices, templates, products, orders, customers may not be implemented yet. Migration should not assume they exist.

### 8. `cn()` Utility Usage (Medium Risk)

`DirtyBar.tsx` uses `cn` from `@zerocraft/ui` which depends on `tailwind-merge`. If `cn` is changed, DirtyBar must be updated simultaneously.

---

## L. Final Recommendations

### Safest Implementation Order

1. **Start with Phase 1 (tokens)** — Add missing CSS variables (`--surface`, `--paper`, `--ink`, `--line`, plus `--zinc-*`/`--amber-*`/`--emerald-*` equivalents if needed) to `tokens.css`. Zero risk, unblocks everything.

2. **Migrate `@zerocraft/ui` package last** — Since it's shared across apps, migrate admin-specific Custom CSS first, then tackle the shared package with cross-app coordination.

3. **Consolidate duplicate shells** — When migrating `WorkspaceFrame.tsx` and `ShellChrome.tsx`, merge into a single implementation using `workspace-shell.css`.

4. **Migrate Settings components before pages** — Settings pages have no direct Tailwind; they become clean automatically once their components are migrated.

5. **Keep Auth and Workspace Shell untouched** — They are already fully Custom CSS and serve as the design reference. Do not modify them.

6. **Verify after each phase** — Run `next build` and `tsc --noEmit` after each phase to catch regressions.

7. **Remove Tailwind last** — Only remove `@import "tailwindcss"` from `globals.css`, `postcss.config.mjs`, and Tailwind dependencies after all components are migrated and verified.

---

## Final Confirmation

- ✅ **No files were modified.**
- ✅ **No files were created or deleted.**
- ✅ **No dependencies were installed or removed.**
- ✅ **No existing colors were changed.** (Studio `#5B4BE0` and Store `#E2542C` verified as implemented in `styles/workspace.css` and `app/globals.css`.)
- ✅ **No runtime application behavior was changed.**

This is a read-only architecture and UI audit only. No implementation was performed.
