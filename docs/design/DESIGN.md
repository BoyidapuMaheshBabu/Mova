# MOVA — Visual Design Source of Truth

This file is the authoritative design specification for the MOVA chat interface.
Implementation agents must read this file and inspect the images in
`docs/design/references/` before changing UI.

## Scope (UI design only)
- Normal LLM chat interface (sidebar + conversation + composer), similar to DeepSeek/ChatGPT web chat.
- Support Light, Dark, and System theme modes using the tokens below.
- Brand name and logo are NOT final — use a neutral placeholder wordmark/icon slot.
- Tool calling / agent cycle / "TOOL CALL" cards shown in the visual references are illustrative ONLY.
  Do NOT implement tool-calling UI unless a later task explicitly asks for it.

## Design philosophy
- Minimal, calm, neutral, comfortable for long conversations.
- Surface hierarchy creates depth; colour is not decoration.
- No navy-blue canvas, no pure-black full-page background, no gradients, no neon effects, no heavy shadows.
- Accent colour is used sparingly: primary Send button, active selection dot/highlight, links, focus rings.

## Light theme tokens
- Canvas: #F7F8F7
- Sidebar: #F0F2F0
- Primary surface: #FFFFFF
- Selected surface: #E5EEF3
- Main text: #202624
- Muted text: #64716C
- Subtle text: #87928D
- Border: #E1E5E2
- Accent: #0369A1

## Dark theme tokens
- Canvas: #20201F
- Sidebar: #191918
- Primary surface: #292928
- Selected surface: #203541
- Main text: #E7E5E4
- Muted text: #AAA8A2
- Subtle text: #888780
- Border: #3A3A38
- Accent: #4A91B5
- Accent foreground: #10212B

## Theme behaviour
- Modes: System / Light / Dark.
- System follows OS preference and updates live.
- Manual Light/Dark overrides System.
- Persist selected theme.
- Centralised CSS variables/tokens only; no scattered hard-coded colours.

## Normal chat layout rules
- Left sidebar: brand placeholder, New chat, Search chats, Recent conversations, bottom account/model slot.
- Main stage: conversation title + model selector slot (OpenRouter / local models later), scrollable messages.
- User message: right-aligned surface card.
- Assistant message: readable plain content on canvas + Copy/Regenerate action row.
- Composer: bottom-docked (or centered in empty state), surface box with Attach/Tools placeholder controls, accent Send/Stop button, muted disclaimer below.
- Desktop: persistent sidebar. Mobile: slide-over drawer. No horizontal overflow at 375 / 768 / 1440px.
- Accessibility: visible focus rings, aria-labels on icon-only buttons, contrast checked in both themes.

## Brand Placement (Logo vs. Name)

### Brand Name (Wordmark)
- Placement: Top-left header of the sidebar (desktop) and slide-over drawer (mobile).
- Content: Text wordmark only (e.g., "MOVA"). No icon next to it.
- Visibility: Always visible when the sidebar/drawer is open.

### Brand Logo (Mark)
- Placement: Centered horizontally in the main stage on the Empty / New Chat state, directly above the greeting text.
- Content: Symbol/mark only (no brand text beside it).
- Visibility: Shown ONLY in the empty/new chat state. Hidden once a conversation has messages.
- Do not use Claude's terracotta starburst or serif copy; use MOVA's neutral theme tokens and placeholder mark/greeting.

### Mobile Empty State Anatomy (Reference: ai-chat-mobile-empty.png)
- Top bar: menu button (left), search/account icons (right).
- Center stack: centered Logo mark above greeting text.
- Bottom: composer bar (Attach +, input, voice/send button).
- EXCLUDE from implementation: the bottom 4-tab navigation bar (Chat/Projects/Code/Artifacts), the "Free plan · Upgrade" pill, and Claude branding/colors.

### Mobile Sidebar Anatomy (Reference: ai-chat-mobile-sidebar.png)
- Top: Brand Name wordmark top-left.
- Sections: Pinned (collapsible), Recents (list + View all), More/Connections link.
- Bottom bar: Settings gear icon (left), Circular New Chat button (right).
- EXCLUDE Claude-specific labels/branding; use MOVA naming and standard neutral tokens.
