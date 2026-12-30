# AGENTS.md — MOVA Engineering & AI Agent Contract

This file is the single source of truth for any AI coding agent (Kilo Code, OpenCode, Nemotron, Super VL, etc.) working in this repository. Read this fully before planning, editing, or running commands.


## Design Source of Truth
- `docs/design/DESIGN.md` — authoritative visual design specification for the MOVA chat interface.
- `docs/design/tokens.json` — machine-readable Light and Dark theme tokens.
- `docs/design/references/` — visual references for palette, surface hierarchy, and layout spacing.

If older theme notes conflict with `docs/design/DESIGN.md`, follow `docs/design/DESIGN.md`.

---

## 1. Project Identity & Phase Scope

- **Product Name:** MOVA
- **Type:** Modern, responsive AI chat interface (UI/UX-only).
- **Current Phase:** Phase 1 — Frontend UI/UX shell with simulated streaming.
- **Goal:** Flagship-quality conversational UI matching a classic ChatGPT/Claude-style neutral dark interface built with native Tailwind, the existing shadcn button, and lucide-react.
- **Design History:** The earlier React Bits / Aurora Glass direction was removed in Slice 07. Do not reintroduce React Bits components, cyan accents, aurora blobs, gradients, or glass blur effects.

### Hard Non-Goals (DO NOT IMPLEMENT)

- No backend/server or database.
- No real LLM calls, no API keys, no Ollama, no WebLLM, no model SDKs.
- No authentication, billing, or analytics.
- No pre-defined/mock chat history in the sidebar (must start empty and populate dynamically from user prompts).
- No fake "UI Demo" badges or keyword-canned bot replies.
- No logo/image generation (text wordmark `MOVA` only).

---

## 2. Tech Stack & Environment

- **OS / Shell:** Windows 11 (PowerShell / CMD).
- **Project Path:** `C:\Users\kumar\OneDrive\Desktop\MOVA` (OneDrive synced; always verify file saves, avoid fighting sync locks).
- **Build:** Vite + React + TypeScript.
- **Styling:** Tailwind CSS v4 via `@tailwindcss/vite` plugin (no postcss config).
- **UI Base:** shadcn/ui — **Base UI**, preset **Nova** (Lucide + Geist), CSS variables ON. Use the existing `src/components/ui/button.tsx`; do not add another UI kit.
- **Linter:** Oxlint (do not introduce ESLint).
- **Path Alias:** `@/*` -> `./src/*` in both `tsconfig.json` and `tsconfig.app.json` (do not re-add deprecated `baseUrl`).
- **Icons:** `lucide-react` only.
- **Removed Dependencies:** `motion`, `@hugeicons/react`, and `@hugeicons/core-free-icons` were uninstalled in Slice 07.
- **Removed Components:** `PromptBar.tsx`, `LineSidebar.tsx`, `SpotlightCard.tsx`, and `GlassSurface.tsx` were deleted in Slice 07. Do not restore them or the React Bits registry.

---

## 3. Design System — "Classic Neutral Dark"

- **Main Background:** `#212121`
- **Sidebar:** `#171717`
- **Elevated Surface / User Bubble / Composer:** `#2f2f2f`
- **Border:** `rgba(255, 255, 255, 0.08)` (composer uses `border-white/10`)
- **Text Primary:** `#ececec`
- **Text Muted:** `#9b9b9b`
- **Accent:** minimal `#ececec` / white for primary actions; optional Claude terracotta `#d97757` only for tiny active feedback (for example pressed thumbs).
- **Forbidden Visuals:** NO cyan, NO aurora blobs, NO gradients, NO glass blur / `backdrop-blur`, NO decorative badges.
- **Surfaces:** Flat, restrained, high-contrast neutral dark UI.
- **User Bubble:** Right-aligned `#2f2f2f`, `rounded-3xl`, `px-4 py-2.5`, text `#ececec`, `max-w-[80%]`.
- **Assistant Message:** Left-aligned plain text directly on the main background (no bubble/glass), `15px` / `1.7` line-height, `#ececec`, `max-w-full`, with an optional small circular `M` avatar.
- **Assistant Actions:** Under the response, compact Copy / Regenerate / ThumbsUp / ThumbsDown icon buttons (`14px` icons), muted `#9b9b9b` with hover `#ececec`; aria-labels required, `aria-pressed` on thumbs, Copy shows a check feedback state for about 1.5s.
- **Typography:** Geist / Inter sans, clean hierarchy.
- **Tokens:** `src/lib/theme.ts` mirrors the CSS custom properties in `src/index.css` (`--mova-*`). Keep them synchronized.

---

## 4. Layout Architecture (Responsive 2-State Chat)

### Shell

- Full viewport height using `h-dvh` (never `h-screen`).
- Root background `#212121`, no ambient background layers.
- Desktop (`md+`): persistent flat sidebar `w-[260px]` (`bg-[#171717]`, `border-r white/8`) + fluid main stage (`flex-1 min-w-0`).
- Mobile (`<768px`): sidebar hidden as a slide-over drawer with backdrop; closes via X, backdrop, Escape, New chat, or session selection. Main column is `inert` while the drawer is open, focus moves into the drawer and returns to the menu button on close, and bottom safe-area insets are respected.

### Sidebar (Top to Bottom)

1. Header: `MOVA` wordmark + collapse/search icons.
2. `New chat` row button with a Plus icon and subtle `hover:bg-white/5`.
3. Sections with plain muted labels:
   - `Pinned` (empty default: "No pinned chats")
   - `Projects` (empty default: "No projects")
   - `Recents` (empty default: "No conversations yet"; dynamic sessions only)
4. Recents: native button list, single-line truncated titles, active row `bg-[#2f2f2f] rounded-lg`.
5. Footer: simple model label row (`MOVA Nova 4`).
6. Must never show a horizontal scrollbar (`overflow-y-auto overflow-x-hidden` on the scroll region).

### Main Stage — Two Distinct States

1. **Empty State (New Chat):**
   - Minimal top bar (`New chat`, ~52px tall).
   - Centered greeting: `"What can I help with?"` (22–28px, normal/medium, `#ececec`).
   - `ClassicComposer` centered directly below the greeting (`max-w-2xl`), **not** bottom-docked.
   - Four compact suggestion buttons underneath: simple icon + text, muted with subtle hover. No gradient cards, no SpotlightCard, no large grid.
2. **Active Chat State:**
   - Minimal top bar (~52px) with the active session title truncated; no decorative badge.
   - Scrollable message column centered at `max-w-3xl` with auto-scroll to bottom.
   - User bubble right-aligned, assistant plain text left-aligned; three muted bouncing dots while streaming content is still empty (respect `prefers-reduced-motion`).
   - **Composer docked at the bottom** with a subtle top border, flat `#212121` background (no blur), safe-area bottom padding, centered `max-w-3xl`, and muted disclaimer above it: `MOVA can make mistakes. Check important info.`
   - Busy streaming shows the circular Stop button; the Stop action clears the interval and marks the response stopped.

### Composer (`src/components/ClassicComposer.tsx`)

- Native Tailwind component with `busy`, `onSend`, and `onStop` props.
- Container: `bg-[#2f2f2f]`, `border border-white/10`, `rounded-3xl`, `px-4 py-3`, constrained to `max-w-2xl` (empty) or `max-w-3xl` (active).
- Auto-growing textarea (1–6 rows), transparent background, `#ececec` text, placeholder `"Message MOVA…"`; Enter sends, Shift+Enter inserts a newline.
- Left: Plus icon button (attach may be a no-op) + static `MOVA` label.
- Right: circular Send button (`ArrowUp`, `bg-[#ececec]`, text `#171717`) when idle/armed; while busy it becomes the circular Stop button (`Square`).
- No sparks, no effort slider, no glass effects.

---

## 5. Component Boundaries & Editing Freedom

| File / Area                                            | Allowed?             | Rules                                                                                                         |
| ------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`                                          | ✅ Full freedom      | Orchestration, layout states, responsive classes, session/streaming state, sidebar drawer, message rendering. |
| `src/components/ClassicComposer.tsx`                   | ✅ Full freedom      | Native composer with `busy`, `onSend`, `onStop`; keep it responsive and accessible.                            |
| `src/components/ui/button.tsx`                         | ⚠️ Restricted        | Existing shadcn/ui Base UI button. Reuse it; do not replace or restyle its internals unless required.         |
| `src/lib/theme.ts`                                     | ✅ Allowed           | Keep classic neutral dark tokens synced with `src/index.css`.                                                  |
| `src/index.css`                                        | ⚠️ Restricted        | Must keep `@import "tailwindcss";` and design tokens only; no component styles or legacy cyan/aurora tokens.  |
| `vite.config.ts` / `tsconfig*.json` / `components.json` | ⚠️ Restricted        | Only touch if a build/alias/registry error requires it; report change.                                        |
| `package.json`                                         | ⛔ Approval required | Do NOT install extra libraries (icons, state managers, UI kits) without human approval.                       |

---

## 6. Git & Version Control Governance

- **`main` branch:** Stable, verified baseline only. **Never edit or commit directly on `main`.**
- **One branch per milestone/task:**
  - `chore/mova-spec` — documentation/contract
  - `fix/composer-responsive` — PromptBar width + responsive container (historical)
  - `feat/two-state-layout` — centered empty state vs bottom-docked active chat (historical)
  - `feat/sidebar-sessions` — empty sections + dynamic sessions + mobile drawer (historical)
  - `polish/mobile-ux` — safe-area, overflow, visual pass (historical)
  - `07-refactor-classic-chat-ui` — classic neutral dark UI refactor; React Bits removed
- **Pre-flight Git check (mandatory before editing):**
  ```powershell
  git branch --show-current
  git status
  ```
