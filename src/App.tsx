import { useEffect, useRef, useState } from "react";
import {
  Menu,
  X,
  Plus,
  Sparkles,
  Copy,
  Check,
  Square,
} from "lucide-react";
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
}

const SUGGESTIONS: Suggestion[] = [
  {
    title: "Explain a complex idea simply",
    prompt: "Explain how transformer models work in simple terms.",
  },
  {
    title: "Design a modern UI",
    prompt: "Give me a modern dark UI concept for an AI assistant app.",
  },
  {
    title: "Write a concise product spec",
    prompt: "Write a concise product spec for a mobile AI chat interface.",
  },
  {
    title: "Brainstorm brand names",
    prompt: "Suggest 10 short, premium, modern brand names for an AI chat product.",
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

  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);
  const activeAssistantIdRef = useRef<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;
  const messages = activeSession?.messages ?? [];
  const lastContent = messages[messages.length - 1]?.content ?? "";
  const activeSessionIndex = sessions.findIndex(
    (s) => s.id === activeSessionId
  );

  useEffect(() => {
    if (messages.length === 0) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [activeSessionId, messages.length, lastContent]);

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

  const startFakeStream = (sessionId: string, prompt: string) => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    stoppedRef.current = false;

    const reply = buildSimulatedReply(prompt);
    const assistantId = createId();
    activeAssistantIdRef.current = assistantId;

    setBusy(true);
    updateSessionMessages(sessionId, (prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", status: "streaming" },
    ]);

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

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-[#0B0F1A] text-slate-100">
      {/* Aurora background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-[140px]" />
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-teal-500/10 blur-[110px]" />
      </div>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-72 max-w-[85vw] flex-col overflow-hidden border-r border-white/10 bg-[#0F1422]/95 shadow-2xl shadow-black/40 backdrop-blur-xl transition-transform duration-300 md:static md:h-auto md:w-80 md:max-w-none md:translate-x-0 md:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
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
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="shrink-0 px-3 pb-3">
          <button
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-sm font-medium text-white transition hover:bg-white/[0.12]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Chat
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 pb-4">
          <p className="mb-2 px-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            Chats
          </p>

          {sessions.length === 0 ? (
            <div className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-6 text-center">
              <p className="text-xs text-slate-400">No conversations yet</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Send a message to start one.
              </p>
            </div>
          ) : (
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
              className="w-full max-w-full overflow-hidden"
            />
          )}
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
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-wide text-white">
                {activeSession ? activeSession.title : "New Conversation"}
              </h1>
              <p className="text-xs text-slate-400">
                {activeSession
                  ? `${activeSession.messages.length} message${
                      activeSession.messages.length === 1 ? "" : "s"
                    }`
                  : "MOVA Assistant"}
              </p>
            </div>
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs text-slate-400">Ready</span>
          </div>
        </header>

        <main
          ref={scrollRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6"
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            {messages.length === 0 ? (
              <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-md">
                  <Sparkles className="h-6 w-6 text-cyan-300" aria-hidden="true" />
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  What shall we explore today?
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-400">
                  Ask anything below, or pick a starter prompt.
                </p>

                <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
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
                      className="cursor-pointer rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:border-cyan-400/30 focus-visible:border-cyan-400/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300/60"
                    >
                      <p className="text-sm font-medium text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                        {item.prompt}
                      </p>
                    </SpotlightCard>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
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
                      <div className="max-w-[85%] break-words rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-sm leading-relaxed text-white shadow-lg shadow-indigo-500/10 sm:max-w-[78%]">
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      </div>
                    ) : (
                      <div className="group relative max-w-[90%] pb-8 sm:max-w-[82%] sm:pb-0">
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
                              <div className="flex items-center gap-1.5 py-1">
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.2s]" />
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.1s]" />
                                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300" />
                              </div>
                            ) : (
                              <p className="whitespace-pre-wrap">{m.content}</p>
                            )}
                          </div>
                        </GlassSurface>

                        {m.content && (
                          <button
                            onClick={() => handleCopy(m.id, m.content)}
                            className="absolute right-1 bottom-0 rounded-lg border border-white/10 bg-[#131A2A] p-1.5 text-slate-400 opacity-100 shadow transition hover:text-white focus-visible:opacity-100 sm:top-2 sm:right-2 sm:bottom-auto sm:opacity-0 sm:group-hover:opacity-100"
                            aria-label="Copy message"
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
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </main>

        <div className="shrink-0 border-t border-white/[0.08] bg-[#0B0F1A]/80 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl sm:px-6">
          <div className="mx-auto w-full max-w-3xl">
            <p className="mb-2 text-center text-[11px] leading-4 text-slate-500">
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
                onClick={stopStreaming}
                className="mx-auto mt-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-slate-300 hover:bg-white/[0.12]"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                Stop generating
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}