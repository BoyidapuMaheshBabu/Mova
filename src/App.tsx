import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  FileText,
  Lightbulb,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ClassicComposer from "@/components/ClassicComposer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ICON_BUTTON_CLASS =
  "rounded-lg text-mova-text-muted hover:bg-white/5 hover:text-mova-text-primary";
const ACTION_BUTTON_CLASS =
  "rounded-lg text-mova-text-muted hover:bg-white/5 hover:text-mova-text-primary";
const SIDEBAR_LABEL_CLASS = "mb-1.5 px-2 text-xs font-medium text-mova-text-muted";
const SIDEBAR_EMPTY_CLASS = "px-2 text-[13px] leading-5 text-mova-text-muted";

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
  prompt: string;
  icon: LucideIcon;
}

const SUGGESTIONS: Suggestion[] = [
  {
    title: "Explain a complex idea",
    prompt: "Explain how transformer models work in simple terms.",
    icon: BookOpen,
  },
  {
    title: "Design a modern UI",
    prompt: "Give me a modern dark UI concept for an AI assistant app.",
    icon: Palette,
  },
  {
    title: "Write a concise product spec",
    prompt: "Write a concise product spec for a mobile AI chat interface.",
    icon: FileText,
  },
  {
    title: "Brainstorm brand names",
    prompt: "Suggest 10 short, premium, modern brand names for an AI chat product.",
    icon: Lightbulb,
  },
];

const STREAM_LEAD_TICKS = 10;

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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackKind>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const openSidebarRef = useRef<HTMLButtonElement>(null);
  const closeSidebarRef = useRef<HTMLButtonElement>(null);
  const expandSidebarRef = useRef<HTMLButtonElement>(null);
  const newChatButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarWasOpenRef = useRef(false);
  const sidebarWasCollapsedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);
  const activeAssistantIdRef = useRef<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;
  const messages = activeSession?.messages ?? [];
  const lastContent = messages[messages.length - 1]?.content ?? "";
  const streamingContent =
    messages.find((m) => m.role === "assistant" && m.status === "streaming")
      ?.content ?? "";
  const hasMessages = messages.length > 0;
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSessions = normalizedQuery
    ? sessions.filter((s) => s.title.toLowerCase().includes(normalizedQuery))
    : sessions;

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
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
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
      if (window.matchMedia("(max-width: 767px)").matches) {
        openSidebarRef.current?.focus();
      }
    }
  }, [sidebarOpen]);

  useEffect(() => {
    if (sidebarCollapsed) {
      expandSidebarRef.current?.focus();
    } else if (sidebarWasCollapsedRef.current) {
      newChatButtonRef.current?.focus();
    }
    sidebarWasCollapsedRef.current = sidebarCollapsed;
  }, [sidebarCollapsed]);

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
    let leadTicks = STREAM_LEAD_TICKS;
    timerRef.current = window.setInterval(() => {
      if (stoppedRef.current) return;
      if (leadTicks > 0) {
        leadTicks -= 1;
        return;
      }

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

  const handleSelectSession = (sessionId: string) => {
    if (busy) stopStreaming();
    setActiveSessionId(sessionId);
    setSidebarOpen(false);
  };

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimeoutRef.current = null;
      }, 1500);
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
    <div className="flex h-dvh w-full overflow-hidden bg-mova-bg-main text-mova-text-primary">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="sidebar"
        aria-label="Sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-[260px] max-w-[85vw] shrink-0 flex-col overflow-hidden border-r border-mova-border bg-mova-bg-sidebar shadow-2xl shadow-black/40 transition-transform duration-200 ease-out motion-reduce:transition-none md:static md:h-auto md:max-w-none md:translate-x-0 md:shadow-none",
          sidebarCollapsed ? "md:hidden" : "md:visible",
          sidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-3">
          <span className="px-1 text-[15px] font-semibold tracking-[-0.01em] text-mova-text-primary">
            MOVA
          </span>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                setSearchOpen((open) => {
                  if (open) setSearchQuery("");
                  return !open;
                });
              }}
              aria-label={searchOpen ? "Close search" : "Search conversations"}
              aria-expanded={searchOpen}
              aria-controls={searchOpen ? "sidebar-search" : undefined}
              className={ICON_BUTTON_CLASS}
            >
              {searchOpen ? (
                <X className="size-4" aria-hidden="true" />
              ) : (
                <Search className="size-4" aria-hidden="true" />
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className={cn(ICON_BUTTON_CLASS, "hidden md:inline-flex")}
            >
              <PanelLeftClose className="size-4" aria-hidden="true" />
            </Button>
            <Button
              ref={closeSidebarRef}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className={cn(ICON_BUTTON_CLASS, "md:hidden")}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {searchOpen && (
          <div className="shrink-0 px-3 pb-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-mova-text-muted"
                aria-hidden="true"
              />
              <input
                id="sidebar-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                autoFocus
                className="h-9 w-full rounded-lg border border-mova-border bg-mova-surface pl-9 pr-3 text-sm text-mova-text-primary placeholder:text-mova-text-muted focus:border-white/25 focus:outline-none focus:ring-2 focus:ring-white/15"
              />
            </div>
          </div>
        )}

        <div className="shrink-0 px-3 pb-3">
          <Button
            ref={newChatButtonRef}
            type="button"
            variant="ghost"
            onClick={handleNewChat}
            className="h-9 w-full justify-start gap-2.5 rounded-lg px-3 text-sm font-normal text-mova-text-primary hover:bg-white/5"
          >
            <Plus className="size-4 text-mova-text-muted" aria-hidden="true" />
            New chat
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-4">
          <nav aria-label="Chat navigation" className="flex flex-col gap-5 pt-1">
            <section aria-labelledby="sidebar-pinned-heading">
              <h2 id="sidebar-pinned-heading" className={SIDEBAR_LABEL_CLASS}>
                Pinned
              </h2>
              <p className={SIDEBAR_EMPTY_CLASS}>No pinned chats</p>
            </section>

            <section aria-labelledby="sidebar-projects-heading">
              <h2 id="sidebar-projects-heading" className={SIDEBAR_LABEL_CLASS}>
                Projects
              </h2>
              <p className={SIDEBAR_EMPTY_CLASS}>No projects</p>
            </section>

            <section aria-labelledby="sidebar-recents-heading">
              <h2 id="sidebar-recents-heading" className={SIDEBAR_LABEL_CLASS}>
                Recents
              </h2>
              {sessions.length === 0 ? (
                <p className={SIDEBAR_EMPTY_CLASS}>No conversations yet</p>
              ) : filteredSessions.length === 0 ? (
                <p className={SIDEBAR_EMPTY_CLASS}>
                  No matching conversations
                </p>
              ) : (
                <div className="flex w-full flex-col gap-0.5 overflow-hidden">
                  {filteredSessions.map((session) => {
                    const isActive = session.id === activeSessionId;
                    return (
                      <Button
                        key={session.id}
                        type="button"
                        variant="ghost"
                        onClick={() => handleSelectSession(session.id)}
                        aria-current={isActive ? "true" : undefined}
                        title={session.title}
                        className={cn(
                          "h-9 w-full min-w-0 justify-start rounded-lg px-3 text-left text-sm font-normal",
                          isActive
                            ? "bg-mova-surface text-mova-text-primary hover:bg-mova-surface hover:text-mova-text-primary"
                            : "text-mova-text-muted hover:bg-white/5 hover:text-mova-text-primary"
                        )}
                      >
                        <span className="min-w-0 truncate">{session.title}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </section>
          </nav>
        </div>

        <div className="shrink-0 border-t border-mova-border px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 md:pb-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-mova-text-muted">Model</span>
            <span className="font-medium text-mova-text-primary">
              MOVA Nova 4
            </span>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div inert={sidebarOpen} className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-mova-border bg-mova-bg-main px-3 sm:px-4">
          <Button
            ref={openSidebarRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            aria-expanded={sidebarOpen}
            aria-controls="sidebar"
            className={cn(ICON_BUTTON_CLASS, "md:hidden")}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
          {sidebarCollapsed && (
            <Button
              ref={expandSidebarRef}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Show sidebar"
              className={cn(ICON_BUTTON_CLASS, "hidden md:inline-flex")}
            >
              <PanelLeftOpen className="size-5" aria-hidden="true" />
            </Button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-sm font-medium text-mova-text-primary">
            {hasMessages && activeSession ? activeSession.title : "New chat"}
          </h1>
        </header>

        {hasMessages ? (
          <>
            <main
              ref={scrollRef}
              className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6"
            >
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                {messages.map((m) => {
                  const isUser = m.role === "user";
                  const isStreamingEmpty =
                    !isUser && m.status === "streaming" && m.content === "";

                  return (
                    <div
                      key={m.id}
                      className={cn(
                        "flex w-full",
                        isUser ? "justify-end" : "items-start gap-3"
                      )}
                    >
                      {isUser ? (
                        <div className="min-w-0 max-w-[80%] whitespace-pre-wrap break-words rounded-3xl bg-mova-surface px-4 py-2.5 text-[15px] leading-6 text-mova-text-primary [overflow-wrap:anywhere]">
                          {m.content}
                        </div>
                      ) : (
                        <>
                          <div
                            aria-hidden="true"
                            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-mova-border bg-mova-surface text-[11px] font-semibold text-mova-text-primary"
                          >
                            M
                          </div>
                          <div className="min-w-0 max-w-full flex-1">
                            {isStreamingEmpty ? (
                              <div
                                role="status"
                                aria-label="MOVA is typing"
                                className="flex min-h-[26px] items-center gap-1.5"
                              >
                                <span
                                  aria-hidden="true"
                                  className="size-1.5 animate-bounce rounded-full bg-mova-text-muted [animation-delay:-0.2s] motion-reduce:animate-none"
                                />
                                <span
                                  aria-hidden="true"
                                  className="size-1.5 animate-bounce rounded-full bg-mova-text-muted [animation-delay:-0.1s] motion-reduce:animate-none"
                                />
                                <span
                                  aria-hidden="true"
                                  className="size-1.5 animate-bounce rounded-full bg-mova-text-muted motion-reduce:animate-none"
                                />
                              </div>
                            ) : (
                              <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.7] text-mova-text-primary [overflow-wrap:anywhere]">
                                {m.content}
                              </p>
                            )}

                            {m.content && (
                              <div
                                role="group"
                                aria-label="Message actions"
                                className="mt-1.5 flex items-center gap-0.5"
                              >
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleCopy(m.id, m.content)}
                                  aria-label="Copy message"
                                  title="Copy"
                                  className={ACTION_BUTTON_CLASS}
                                >
                                  {copiedId === m.id ? (
                                    <Check
                                      className="size-3.5 text-mova-text-primary"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Copy
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleRegenerate(m.id)}
                                  disabled={busy}
                                  aria-label="Regenerate response"
                                  title="Regenerate"
                                  className={cn(
                                    ACTION_BUTTON_CLASS,
                                    "disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-mova-text-muted"
                                  )}
                                >
                                  <RotateCcw
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleFeedback(m.id, "up")}
                                  aria-label="Like response"
                                  aria-pressed={feedback[m.id] === "up"}
                                  title="Good response"
                                  className={cn(
                                    ACTION_BUTTON_CLASS,
                                    feedback[m.id] === "up" &&
                                      "bg-mova-terracotta/10 text-mova-terracotta hover:bg-mova-terracotta/15 hover:text-mova-terracotta"
                                  )}
                                >
                                  <ThumbsUp
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Button>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  onClick={() => handleFeedback(m.id, "down")}
                                  aria-label="Dislike response"
                                  aria-pressed={feedback[m.id] === "down"}
                                  title="Bad response"
                                  className={cn(
                                    ACTION_BUTTON_CLASS,
                                    feedback[m.id] === "down" &&
                                      "bg-mova-terracotta/10 text-mova-terracotta hover:bg-mova-terracotta/15 hover:text-mova-terracotta"
                                  )}
                                >
                                  <ThumbsDown
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </Button>

                                <span
                                  role="status"
                                  aria-live="polite"
                                  className="sr-only"
                                >
                                  {copiedId === m.id
                                    ? "Response copied to clipboard"
                                    : ""}
                                </span>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </main>

            <div className="shrink-0 border-t border-mova-border bg-mova-bg-main px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-6">
              <div className="mx-auto w-full max-w-3xl">
                <p className="mb-2 text-center text-[11px] leading-4 text-mova-text-muted">
                  MOVA can make mistakes. Check important info.
                </p>
                <ClassicComposer
                  busy={busy}
                  onSend={handleSend}
                  onStop={stopStreaming}
                />
              </div>
            </div>
          </>
        ) : (
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 sm:px-6">
            <div className="mx-auto my-auto flex w-full max-w-2xl flex-col py-8">
              <h2 className="text-center text-[26px] font-medium leading-tight tracking-[-0.02em] text-mova-text-primary sm:text-[28px]">
                What can I help with?
              </h2>

              <div className="mt-6 w-full">
                <ClassicComposer
                  busy={busy}
                  onSend={handleSend}
                  onStop={stopStreaming}
                />
              </div>

              <div
                role="group"
                aria-label="Suggestions"
                className="mt-4 grid w-full grid-cols-1 gap-2 sm:grid-cols-2"
              >
                {SUGGESTIONS.map((item) => (
                  <Button
                    key={item.title}
                    type="button"
                    variant="ghost"
                    onClick={() => handleSend(item.prompt)}
                    className="h-auto min-w-0 justify-start gap-2.5 rounded-xl border border-mova-border bg-transparent px-3.5 py-2.5 text-left text-sm font-normal text-mova-text-muted hover:bg-white/[0.05] hover:text-mova-text-primary"
                  >
                    <item.icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {item.title}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
