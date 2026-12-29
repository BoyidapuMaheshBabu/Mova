import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  Menu,
  X,
  Plus,
  Sparkles,
  Copy,
  Check,
  Square,
  ChevronDown,
  BookOpen,
  Palette,
  FileText,
  Lightbulb,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import PromptBar from "@/components/PromptBar";
import LineSidebar from "@/components/LineSidebar";
import SpotlightCard from "@/components/SpotlightCard";
import GlassSurface from "@/components/GlassSurface";
import {
  accent,
  surface,
  textPrimary,
  textMuted,
  withAlpha,
} from "@/lib/theme";

const SPOTLIGHT_COLOR = withAlpha(accent, 0.22);

const FOCUS_RING_CLASS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300/60";
const ACTION_BUTTON_CLASS = `inline-flex h-7 w-7 items-center justify-center rounded-lg transition motion-reduce:transition-none ${FOCUS_RING_CLASS}`;
const ACTION_IDLE_CLASS =
  "text-slate-400 hover:bg-white/[0.06] hover:text-white";
const SIDEBAR_LABEL_CLASS =
  "mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400";
const SIDEBAR_EMPTY_CLASS =
  "rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-xs text-slate-400";
const RECENTS_ITEM_FOCUS_CLASS =
  "[&_li]:rounded-lg [&_li]:outline-none [&_li:focus-visible]:outline-solid [&_li:focus-visible]:outline-2 [&_li:focus-visible]:outline-offset-4 [&_li:focus-visible]:outline-cyan-300/60 motion-reduce:[&_li>span]:[transform:none]";

type FeedbackKind = "up" | "down";

type Role = "user" | "assistant";

interface Message {
  id: string;
  role: Role;
  content: string;
  status?: "streaming" | "done" | "stopped";
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
}

interface Suggestion {
  title: string;
  subtitle: string;
  prompt: string;
  icon: LucideIcon;
}

const SUGGESTIONS: Suggestion[] = [
  {
    title: "Explain a complex idea simply",
    subtitle: "Break down a tricky concept in plain words",
    prompt: "Explain how transformer models work in simple terms.",
    icon: BookOpen,
  },
  {
    title: "Design a modern UI",
    subtitle: "Get a dark, polished interface concept",
    prompt: "Give me a modern dark UI concept for an AI assistant app.",
    icon: Palette,
  },
  {
    title: "Write a concise product spec",
    subtitle: "Outline a focused feature spec",
    prompt: "Write a concise product spec for a mobile AI chat interface.",
    icon: FileText,
  },
  {
    title: "Brainstorm brand names",
    subtitle: "Explore short, premium name ideas",
    prompt: "Suggest 10 short, premium, modern brand names for an AI chat product.",
    icon: Lightbulb,
  },
];

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeSessionTitle(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 20 ? `${clean.slice(0, 20).trimEnd()}…` : clean;
}

function buildSimulatedReply(prompt: string): string {
  return `You asked: "${prompt}"\n\nThis is a clean frontend shell. Connect your local model or API service to replace this streamed placeholder with real assistant responses.`;
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackKind>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const recentsRef = useRef<HTMLDivElement>(null);
  const openSidebarRef = useRef<HTMLButtonElement>(null);
  const closeSidebarRef = useRef<HTMLButtonElement>(null);
  const sidebarWasOpenRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);
  const activeAssistantIdRef = useRef<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;
  const messages = activeSession?.messages ?? [];
  const lastContent = messages[messages.length - 1]?.content ?? "";
  const streamingContent =
    messages.find((m) => m.role === "assistant" && m.status === "streaming")
      ?.content ?? "";
  const activeSessionIndex = sessions.findIndex(
    (s) => s.id === activeSessionId
  );
  const hasMessages = messages.length > 0;
  const sessionTitlesKey = sessions.map((s) => s.title).join("\n");

  useEffect(() => {
    if (messages.length === 0) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [activeSessionId, messages.length, lastContent, streamingContent]);

  useEffect(() => {
    const container = recentsRef.current;
    if (!container) return;

    // LineSidebar renders nav > ul > li; expose each item as a button while
    // keeping the outer "Chat navigation" landmark as the single nav region.
    container.querySelector("nav")?.setAttribute("role", "none");
    container.querySelector("ul")?.setAttribute("role", "none");

    const items = container.querySelectorAll<HTMLLIElement>(
      "nav > ul > li"
    );
    const titles = sessionTitlesKey ? sessionTitlesKey.split("\n") : [];
    items.forEach((item, index) => {
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      const title = titles[index];
      item.setAttribute(
        "aria-label",
        title ? `Open chat: ${title}` : `Open chat ${index + 1}`
      );
    });
  }, [sessionTitlesKey]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarOpen(false);
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (sidebarOpen) {
      let innerFrame = 0;
      const outerFrame = window.requestAnimationFrame(() => {
        innerFrame = window.requestAnimationFrame(() => {
          closeSidebarRef.current?.focus();
        });
      });
      sidebarWasOpenRef.current = true;
      return () => {
        window.cancelAnimationFrame(outerFrame);
        window.cancelAnimationFrame(innerFrame);
      };
    }

    if (sidebarWasOpenRef.current) {
      sidebarWasOpenRef.current = false;
      openSidebarRef.current?.focus();
    }
  }, [sidebarOpen]);

  const updateSessionMessages = (
    sessionId: string,
    updater: (prev: Message[]) => Message[]
  ) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, messages: updater(s.messages) } : s
      )
    );
  };

  const stopStreaming = () => {
    stoppedRef.current = true;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setBusy(false);

    const sid = activeSessionId;
    const aid = activeAssistantIdRef.current;
    if (sid && aid) {
      updateSessionMessages(sid, (prev) =>
        prev.map((m) => (m.id === aid ? { ...m, status: "stopped" } : m))
      );
    }
    activeAssistantIdRef.current = null;
  };

  const startFakeStream = (
    sessionId: string,
    prompt: string,
    replaceMessageId?: string
  ) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    stoppedRef.current = false;

    const reply = buildSimulatedReply(prompt);
    const assistantId = createId();
    activeAssistantIdRef.current = assistantId;
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      status: "streaming",
    };

    setBusy(true);
    updateSessionMessages(sessionId, (prev) => {
      if (replaceMessageId) {
        const targetIndex = prev.findIndex(
          (m) => m.id === replaceMessageId && m.role === "assistant"
        );
        if (targetIndex >= 0) {
          const next = [...prev];
          next[targetIndex] = assistantMessage;
          return next;
        }
      }
      return [...prev, assistantMessage];
    });

    let index = 0;
    timerRef.current = window.setInterval(() => {
      if (stoppedRef.current) return;
      index += 1;
      const slice = reply.slice(0, index);

      updateSessionMessages(sessionId, (prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: slice,
                status: index >= reply.length ? "done" : "streaming",
              }
            : m
        )
      );

      if (index >= reply.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        activeAssistantIdRef.current = null;
        setBusy(false);
      }
    }, 16);
  };

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const userMsg: Message = {
      id: createId(),
      role: "user",
      content: trimmed,
      status: "done",
    };

    let targetSessionId = activeSessionId;

    if (!targetSessionId) {
      const newSession: ChatSession = {
        id: createId(),
        title: makeSessionTitle(trimmed),
        messages: [userMsg],
      };
      targetSessionId = newSession.id;
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
    } else {
      updateSessionMessages(targetSessionId, (prev) => [...prev, userMsg]);
    }

    startFakeStream(targetSessionId, trimmed);
  };

  const handleNewChat = () => {
    stopStreaming();
    setActiveSessionId(null);
    setSidebarOpen(false);
  };

  const handleSelectSession = (arg: unknown) => {
    if (busy) stopStreaming();

    if (typeof arg === "number" && sessions[arg]) {
      setActiveSessionId(sessions[arg].id);
    } else if (typeof arg === "string") {
      const found = sessions.find((s) => s.title === arg);
      if (found) setActiveSessionId(found.id);
    }
    setSidebarOpen(false);
  };

  const handleRecentsKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    const item = target?.closest<HTMLElement>("li");
    if (!item || !event.currentTarget.contains(item)) return;

    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("nav > ul > li")
    );
    const index = items.indexOf(item);
    if (index < 0) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      item.click();
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === "ArrowDown") {
      nextIndex = Math.min(items.length - 1, index + 1);
    } else if (event.key === "ArrowUp") {
      nextIndex = Math.max(0, index - 1);
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    items[nextIndex]?.focus();
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const handleRegenerate = (messageId: string) => {
    const sid = activeSessionId;
    if (!sid) return;

    const session = sessions.find((s) => s.id === sid);
    if (!session) return;

    const targetIndex = session.messages.findIndex(
      (m) => m.id === messageId && m.role === "assistant"
    );
    if (targetIndex < 0) return;

    let prompt = "";
    for (let i = targetIndex - 1; i >= 0; i--) {
      if (session.messages[i].role === "user") {
        prompt = session.messages[i].content.trim();
        break;
      }
    }
    if (!prompt) return;

    if (busy || timerRef.current || activeAssistantIdRef.current) {
      stopStreaming();
    }

    setFeedback((prev) => {
      if (!(messageId in prev)) return prev;
      const next = { ...prev };
      delete next[messageId];
      return next;
    });

    startFakeStream(sid, prompt, messageId);
  };

  const handleFeedback = (id: string, kind: FeedbackKind) => {
    setFeedback((prev) => {
      const next = { ...prev };
      if (next[id] === kind) {
        delete next[id];
      } else {
        next[id] = kind;
      }
      return next;
    });
  };

  return (
    <div className="relative isolate flex h-dvh w-full overflow-hidden bg-[#0B0F1A] text-slate-100">
      {/* Aurora background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-[140px]" />
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-teal-500/10 blur-[110px]" />
      </div>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 max-w-[85vw] shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#0E1320]/95 shadow-2xl shadow-black/40 backdrop-blur-xl transition-[transform,visibility] duration-300 motion-reduce:transition-none md:static md:visible md:h-auto md:w-80 md:max-w-none md:translate-x-0 md:shadow-none ${
          sidebarOpen
            ? "visible translate-x-0"
            : "invisible -translate-x-full"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-sm font-bold text-slate-950">
              M
            </span>
            <span className="text-lg font-semibold tracking-wider text-white">
              MOVA
            </span>
          </div>
          <button
            ref={closeSidebarRef}
            type="button"
            onClick={() => setSidebarOpen(false)}
            className={`rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white motion-reduce:transition-none md:hidden ${FOCUS_RING_CLASS}`}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="shrink-0 px-3 pb-3">
          <button
            type="button"
            onClick={handleNewChat}
            className={`flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-2.5 text-sm font-medium text-white transition hover:bg-white/[0.12] motion-reduce:transition-none ${FOCUS_RING_CLASS}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New chat
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-4">
          <nav aria-label="Chat navigation" className="flex flex-col gap-5 pt-1">
            <section aria-labelledby="sidebar-pinned-heading">
              <h2 id="sidebar-pinned-heading" className={SIDEBAR_LABEL_CLASS}>
                Pinned
              </h2>
              <div className={SIDEBAR_EMPTY_CLASS}>No pinned chats</div>
            </section>

            <section aria-labelledby="sidebar-projects-heading">
              <h2 id="sidebar-projects-heading" className={SIDEBAR_LABEL_CLASS}>
                Projects
              </h2>
              <div className={SIDEBAR_EMPTY_CLASS}>No projects</div>
            </section>

            <section aria-labelledby="sidebar-recents-heading">
              <h2 id="sidebar-recents-heading" className={SIDEBAR_LABEL_CLASS}>
                Recents
              </h2>
              {sessions.length === 0 ? (
                <div className={SIDEBAR_EMPTY_CLASS}>
                  Your conversations will appear here.
                </div>
              ) : (
                <div
                  ref={recentsRef}
                  onKeyDown={handleRecentsKeyDown}
                  className="w-full max-w-full overflow-hidden"
                >
                  <LineSidebar
                    items={sessions.map((s) => s.title)}
                    accentColor={accent}
                    textColor={textMuted}
                    markerColor={accent}
                    proximityRadius={120}
                    markerLength={32}
                    markerGap={8}
                    fontSize={0.875}
                    defaultActive={
                      activeSessionIndex >= 0 ? activeSessionIndex : null
                    }
                    onItemClick={handleSelectSession}
                    className={`w-full max-w-full overflow-hidden ${RECENTS_ITEM_FOCUS_CLASS}`}
                  />
                </div>
              )}
            </section>
          </nav>
        </div>

        <div className="shrink-0 border-t border-white/10 px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4">
          <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
            <span className="text-xs text-slate-400">Model</span>
            <span className="text-xs font-medium text-cyan-300">
              MOVA Nova 4
            </span>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div
        inert={sidebarOpen}
        className="flex min-w-0 flex-1 flex-col"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              ref={openSidebarRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={`rounded-lg p-2 text-slate-300 transition hover:bg-white/10 motion-reduce:transition-none md:hidden ${FOCUS_RING_CLASS}`}
              aria-label="Open sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="sidebar"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5">
                <h1 className="truncate text-sm font-semibold tracking-wide text-white">
                  {hasMessages && activeSession
                    ? activeSession.title
                    : "New chat"}
                </h1>
                {hasMessages && activeSession && (
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="truncate text-xs text-slate-400">
                {hasMessages
                  ? `${messages.length} message${
                      messages.length === 1 ? "" : "s"
                    }`
                  : "MOVA Assistant"}
              </p>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            <span className="text-xs text-slate-400">Ready</span>
          </div>
        </header>

        {hasMessages ? (
          <>
            <main
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6"
            >
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
                {messages.map((m) => {
                  const isUser = m.role === "user";
                  const isStreamingEmpty =
                    !isUser && m.status === "streaming" && m.content === "";

                  return (
                    <div
                      key={m.id}
                      className={`flex w-full ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {isUser ? (
                        <div className="min-w-0 max-w-[85%] break-words rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-sm leading-relaxed text-white shadow-lg shadow-indigo-500/10 sm:max-w-[78%]">
                          <p className="whitespace-pre-wrap">{m.content}</p>
                        </div>
                      ) : (
                        <div className="min-w-0 max-w-[90%] sm:max-w-[82%]">
                          <GlassSurface
                            width="100%"
                            height="auto"
                            borderRadius={16}
                            backgroundOpacity={0.08}
                            saturation={1.2}
                            blur={12}
                            className="w-full max-w-full overflow-hidden border border-white/10"
                          >
                            <div className="w-full min-w-0 break-words px-4 py-2.5 text-sm leading-relaxed text-slate-100">
                              {isStreamingEmpty ? (
                                <div
                                  role="status"
                                  aria-label="MOVA is typing"
                                  className="flex items-center gap-1.5 py-1"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 motion-reduce:animate-none [animation-delay:-0.2s]"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 motion-reduce:animate-none [animation-delay:-0.1s]"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 motion-reduce:animate-none"
                                  />
                                </div>
                              ) : (
                                <p className="whitespace-pre-wrap">{m.content}</p>
                              )}
                            </div>
                          </GlassSurface>

                          {m.content && (
                            <div
                              role="group"
                              aria-label="Message actions"
                              className="mt-1.5 flex items-center gap-0.5"
                            >
                              <button
                                type="button"
                                onClick={() => handleCopy(m.id, m.content)}
                                aria-label="Copy message"
                                className={`${ACTION_BUTTON_CLASS} ${ACTION_IDLE_CLASS}`}
                              >
                                {copiedId === m.id ? (
                                  <Check
                                    className="h-3.5 w-3.5 text-emerald-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Copy
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRegenerate(m.id)}
                                disabled={busy}
                                aria-label="Regenerate response"
                                className={`${ACTION_BUTTON_CLASS} ${ACTION_IDLE_CLASS} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400`}
                              >
                                <RotateCcw
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleFeedback(m.id, "up")}
                                aria-label="Like response"
                                aria-pressed={feedback[m.id] === "up"}
                                className={`${ACTION_BUTTON_CLASS} ${
                                  feedback[m.id] === "up"
                                    ? "bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/15"
                                    : ACTION_IDLE_CLASS
                                }`}
                              >
                                <ThumbsUp
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleFeedback(m.id, "down")}
                                aria-label="Dislike response"
                                aria-pressed={feedback[m.id] === "down"}
                                className={`${ACTION_BUTTON_CLASS} ${
                                  feedback[m.id] === "down"
                                    ? "bg-rose-400/10 text-rose-400 hover:bg-rose-400/15"
                                    : ACTION_IDLE_CLASS
                                }`}
                              >
                                <ThumbsDown
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </main>

            <div className="shrink-0 border-t border-white/[0.08] bg-[#0B0F1A]/80 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:px-6">
              <div className="mx-auto w-full max-w-3xl">
                <p className="mb-2 text-center text-[11px] leading-4 text-slate-400">
                  MOVA can make mistakes. Check important info.
                </p>
                <PromptBar
                  placeholder="Message MOVA…"
                  width={768}
                  background={surface}
                  color={textPrimary}
                  menuBackground={surface}
                  sparkColor={accent}
                  busy={busy}
                  onSend={handleSend}
                  onStop={stopStreaming}
                />
                {busy && (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    className={`mx-auto mt-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-slate-300 transition hover:bg-white/[0.12] motion-reduce:transition-none ${FOCUS_RING_CLASS}`}
                  >
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    Stop generating
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 sm:px-6">
            <div className="mx-auto my-auto flex w-full max-w-2xl flex-col py-8 sm:py-10">
              <div className="flex flex-col items-center text-center">
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md">
                  <Sparkles className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-light tracking-tight text-white sm:text-3xl">
                  What's on the agenda today?
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-400">
                  Ask anything, or pick a quick action to get started.
                </p>
              </div>

              <div className="mx-auto mt-7 w-full max-w-2xl">
                <PromptBar
                  placeholder="Ask MOVA…"
                  width={768}
                  background={surface}
                  color={textPrimary}
                  menuBackground={surface}
                  sparkColor={accent}
                  busy={busy}
                  onSend={handleSend}
                  onStop={stopStreaming}
                />
              </div>

              <div
                role="group"
                aria-label="Quick actions"
                className="mx-auto mt-5 flex w-full max-w-2xl flex-col gap-2"
              >
                {SUGGESTIONS.map((item) => (
                  <SpotlightCard
                    key={item.title}
                    role="button"
                    tabIndex={0}
                    aria-label={`Use suggestion: ${item.title}`}
                    onClick={() => handleSend(item.prompt)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleSend(item.prompt);
                      }
                    }}
                    spotlightColor={SPOTLIGHT_COLOR}
                    style={{
                      borderRadius: "12px",
                      padding: "8px 14px",
                      boxShadow: "none",
                    }}
                    className={`group flex w-full cursor-pointer items-center gap-3 border border-white/10 bg-white/[0.04] text-left transition hover:border-cyan-400/30 hover:bg-white/[0.06] focus-visible:border-cyan-400/40 motion-reduce:transition-none ${FOCUS_RING_CLASS}`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-cyan-300">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium leading-[18px] text-slate-100">
                        {item.title}
                      </span>
                      <span className="block truncate text-[11px] leading-[14px] text-slate-400">
                        {item.subtitle}
                      </span>
                    </span>
                  </SpotlightCard>
                ))}
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}