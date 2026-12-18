# AGENTS.md — MOVA Engineering & AI Agent Contract

This file is the single source of truth for any AI coding agent (Kilo Code, OpenCode, Nemotron, Super VL, etc.) working in this repository. Read this fully before planning, editing, or running commands.

---

## 1. Project Identity & Phase Scope

- **Product Name:** MOVA
- **Type:** Modern, premium, responsive AI chat interface (UI/UX-only).
- **Current Phase:** Phase 1 — Frontend UI/UX shell with simulated streaming.
- **Goal:** Flagship-quality conversational UI matching modern chat layouts (ChatGPT-inspired 2-state layout, aurora glass theme, React Bits components).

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
- **Build:** Vite v9 + React + TypeScript.
- **Styling:** Tailwind CSS v4 via `@tailwindcss/vite` plugin (no postcss config).
- **UI Base:** shadcn/ui — **Base UI**, preset **Nova** (Lucide + Geist), CSS variables ON.
- **Linter:** Oxlint (do not introduce ESLint).
- **Path Alias:** `@/*` -> `./src/*` in both `tsconfig.json` and `tsconfig.app.json` (do not re-add deprecated `baseUrl`).
- **React Bits Registry:** configured in `components.json`:
  `"@react-bits": "https://reactbits.dev/r/{name}.json"`
- **Installed React Bits Components (free tier):**
  - `src/components/PromptBar.tsx`
  - `src/components/LineSidebar.tsx`
  - `src/components/SpotlightCard.tsx`
  - `src/components/GlassSurface.tsx`

---

## 3. Design System — "Aurora Glass"

- **Base Background:** `#0B0F1A`
- **Surface / Composer / Sidebar:** `#151A28` / `#0E1320`
- **Accent / Spark:** Cyan `#00f4f1`
- **Text:** Primary `#F1F5F9` / `#E2E8F0`, Muted `#94A3B8`
- **Ambient Background:** Indigo, cyan, and teal radial blur blobs (subtle, non-distracting).
- **Surfaces:** Frosted glass (`GlassSurface`, `backdrop-blur`), 1px subtle borders (`border-white/10`).
- **User Bubble:** Right-aligned compact gradient pill (`from-indigo-500 to-cyan-500`).
- **Assistant Bubble:** Left-aligned `GlassSurface` block + bottom action toolbar (`Copy`, `Regenerate`, `ThumbsUp`, `ThumbsDown`).
- **Typography:** Geist / Inter sans, clean hierarchy, no dull plain black/white only theme.

---

## 4. Layout Architecture (Responsive 2-State Chat)

### Shell

- Full viewport height using `h-dvh` (never `h-screen`).
- 2 columns on desktop (`md+`): persistent sidebar (`w-72`) + fluid main stage (`flex-1 min-w-0`).
- Mobile (`<768px`): sidebar hidden as slide-over drawer with backdrop; toggled by menu button; bottom safe-area inset respected.

### Sidebar (Top to Bottom)

1. Header: `M` badge + `MOVA` wordmark + search icon.
2. `New chat` full-width pill button.
3. Sections:
   - `Pinned` (empty default: "No pinned chats")
   - `Projects` (empty default: "No projects")
   - `Recents` (empty default; renders dynamic sessions via `LineSidebar`)
4. Footer: model pill (`MOVA Nova 3`).
5. Must never show a horizontal scrollbar (`overflow-x-hidden`).

### Main Stage — Two Distinct States

1. **Empty State (New Chat):**
   - Minimal top bar (`New chat`).
   - Centered greeting: `"What's on the agenda today?"` (or approved MOVA equivalent).
   - **PromptBar centered directly below greeting** (`max-w-2xl`).
   - Compact quick-action rows underneath using `SpotlightCard` (no large 4-card grid).
2. **Active Chat State:**
   - Top bar: active session title + chevron; status indicator on right.
   - Scrollable message stream (`max-w-3xl`, centered), auto-scroll to bottom.
   - **PromptBar docked at bottom** inside composer dock, with small disclaimer above it (`MOVA can make mistakes. Check important info.`).
   - Stop button visible/functional while `busy`.

### Composer (`PromptBar`) Rules

- Must be fluid/responsive: full width on mobile, constrained (`max-w-2xl` empty / `max-w-3xl` active) on desktop.
- Must not appear cramped/narrow on desktop or overflow on mobile.
- Required visual props:
  - `background="#151A28"`
  - `color="#E2E8F0"`
  - `menuBackground="#151A28"`
  - `sparkColor="#00f4f1"`
- Required behavioral props: `busy`, `onSend`, `onStop`.
- `placeholder="Ask MOVA…"` or `"Message MOVA…"`.

---

## 5. Component Boundaries & Editing Freedom

| File / Area                                                   | Allowed?             | Rules                                                                                                                                                   |
| ------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`                                                 | ✅ Full freedom      | Orchestration, layout states, responsive classes, session state                                                                                         |
| Layout/UI wrapper files under `src/components/` or `src/lib/` | ✅ Allowed           | Create small helper components/types only if it improves clarity                                                                                        |
| `src/components/PromptBar.tsx`                                | ⚠️ Restricted        | Do NOT rewrite internals. Only pass props or make a minimal container/wrapper fix if responsiveness is blocked. Report exact prop/interface if blocked. |
| `src/components/LineSidebar.tsx`                              | ⚠️ Restricted        | Do NOT rewrite internals. Use props + wrapper classes (`w-full overflow-hidden`).                                                                       |
| `src/components/SpotlightCard.tsx`                            | ⚠️ Restricted        | Do NOT rewrite internals. Style via wrapper classes/props.                                                                                              |
| `src/components/GlassSurface.tsx`                             | ⚠️ Restricted        | Do NOT rewrite internals. Ensure wrapper `w-full max-w-full overflow-hidden`.                                                                           |
| `src/index.css`                                               | ⚠️ Restricted        | Must keep `@import "tailwindcss";` and design tokens only.                                                                                              |
| `vite.config.ts` / `tsconfig*.json` / `components.json`       | ⚠️ Restricted        | Only touch if a build/alias/registry error requires it; report change.                                                                                  |
| `package.json`                                                | ⛔ Approval required | Do NOT install extra libraries (icons, state managers, UI kits) without human approval.                                                                 |

---

## 6. Git & Version Control Governance

- **`main` branch:** Stable, verified baseline only. **Never edit or commit directly on `main`.**
- **One branch per milestone/task:**
  - `chore/mova-spec` — documentation/contract
  - `fix/composer-responsive` — PromptBar width + responsive container
  - `feat/two-state-layout` — centered empty state vs bottom-docked active chat
  - `feat/sidebar-sessions` — empty sections + dynamic sessions + mobile drawer
  - `polish/mobile-ux` — safe-area, overflow, Super VL visual pass
- **Pre-flight Git check (mandatory before editing):**
  ```powershell
  git branch --show-current
  git status
  ```
