"use client";

import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "./message-bubble";
import { TypingIndicatorBubble } from "./typing-indicator";
import { InterviewTimer } from "./interview-timer";
import { InterviewSummary } from "./interview-summary";
import { ChatInput } from "./chat-input";
import { ErrorAlert } from "./error-alert";
import { sendChatMessage, evaluateInterview } from "@/lib/chat-api";
import { BookmarkModal } from "./bookmark-modal";
import { ChatHistorySidebar } from "./chat-history-sidebar";
import { PRESET_PROMPTS } from "@/lib/constants";
import {
  loadBookmarksFromStorage,
  saveBookmarksToStorage,
  type BookmarkedQuestion,
} from "@/lib/bookmarks";
import { useInterviewTimer } from "@/hooks/use-interview-timer";
import {
  loadChatSessions,
  saveChatSessions,
  toRuntimeMessages,
  type ChatSession,
} from "@/lib/chat-sessions";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import {
  type ChatMessage,
  type Difficulty,
  type InterviewRole,
  type InterviewScorecard,
} from "@/types";

const actionButtonClass =
  "border-border/70 bg-gradient-to-r from-indigo-500/10 via-indigo-500/5 to-violet-500/10 text-foreground transition-all duration-200 hover:-translate-y-px hover:border-indigo-400/40 hover:from-indigo-500/15 hover:to-violet-500/15 hover:shadow-sm active:scale-[0.98]";

type ChatContainerProps = {
  selectedRole: InterviewRole;
};

function toSerializableMessages(messages: ChatMessage[]): ChatSession["messages"] {
  return messages.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    timestamp: message.timestamp.toISOString(),
  }));
}

function toApiMessages(messages: ChatMessage[]): Array<{ role: "user" | "assistant"; content: string }> {
  return messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));
}

function makeSessionTitle(text: string): string {
  const trimmed = text.trim();
  return trimmed.length > 60 ? `${trimmed.slice(0, 57)}...` : trimmed;
}

function isGoodResponse(text: string): boolean {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  return words >= 12 && trimmed.length >= 50;
}

function difficultyFromGoodCount(goodCount: number): Difficulty {
  if (goodCount >= 4) return "hard";
  if (goodCount >= 2) return "medium";
  return "easy";
}

function difficultyLabel(difficulty: Difficulty): string {
  return difficulty[0].toUpperCase() + difficulty.slice(1);
}

function isQuestionMessage(text: string): boolean {
  return text.includes("?");
}

export function ChatContainer({ selectedRole }: ChatContainerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [interviewEnded, setInterviewEnded] = useState(false);
  const [summaryScores, setSummaryScores] = useState<InterviewScorecard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>([]);
  const [bookmarksHydrated, setBookmarksHydrated] = useState(false);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionsHydrated, setSessionsHydrated] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [interviewMode, setInterviewMode] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [goodResponseCount, setGoodResponseCount] = useState(0);

  const lastFailedRequestRef = useRef<{
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    mode: "interview" | "hint";
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inFlightRef = useRef<AbortController | null>(null);
  const lastTimerWarningRef = useRef<string | null>(null);

  const {
    timeLeft,
    formatted: timerText,
    warningMessage: timerWarning,
    start: startTimer,
    reset: resetTimer,
  } = useInterviewTimer(120);

  const presetPrompts = useMemo(
    () => [...PRESET_PROMPTS[selectedRole]],
    [selectedRole]
  );

  const bookmarkIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const roleSessions = useMemo(
    () =>
      sessions
        .filter((session) => session.role === selectedRole)
        .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp)),
    [sessions, selectedRole]
  );

  const toggleBookmark = useCallback((msg: ChatMessage) => {
    if (msg.role !== "assistant" || !isQuestionMessage(msg.content)) return;
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === msg.id);
      if (exists) {
        return prev.filter((b) => b.id !== msg.id);
      }
      return [
        ...prev,
        {
          id: msg.id,
          content: msg.content,
          savedAt: new Date().toISOString(),
        },
      ];
    });
  }, []);

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  useLayoutEffect(() => {
    if (summaryScores) return;
    scrollToBottom("auto");
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => scrollToBottom("smooth"));
    });
    return () => cancelAnimationFrame(id);
  }, [messages, isTyping, scrollToBottom, summaryScores]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!timerWarning) return;
    if (lastTimerWarningRef.current === timerWarning) return;
    lastTimerWarningRef.current = timerWarning;
    toast(timerWarning);
  }, [timerWarning]);

  useEffect(() => {
    return () => {
      inFlightRef.current?.abort();
      inFlightRef.current = null;
      resetTimer();
    };
  }, [resetTimer]);

  useEffect(() => {
    setBookmarks(
      loadBookmarksFromStorage().filter((item) => isQuestionMessage(item.content))
    );
    setBookmarksHydrated(true);

    const storedSessions = loadChatSessions();
    setSessions(storedSessions);
    setSessionsHydrated(true);
  }, []);

  useEffect(() => {
    if (!bookmarksHydrated) return;
    saveBookmarksToStorage(bookmarks);
  }, [bookmarks, bookmarksHydrated]);

  useEffect(() => {
    if (!sessionsHydrated) return;
    saveChatSessions(sessions);
  }, [sessions, sessionsHydrated]);

  useEffect(() => {
    if (!activeSessionId || messages.length === 0) return;
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSessionId) return session;
        return {
          ...session,
          timestamp: new Date().toISOString(),
          messages: toSerializableMessages(messages),
        };
      })
    );
  }, [activeSessionId, messages]);

  const resetInterview = useCallback(() => {
    inFlightRef.current?.abort();
    inFlightRef.current = null;
    resetTimer();
    lastTimerWarningRef.current = null;
    setMessages([]);
    setInput("");
    setInterviewEnded(false);
    setSummaryScores(null);
    setError(null);
    setIsTyping(false);
    setIsEvaluating(false);
    setActiveSessionId(null);
    setGoodResponseCount(0);
    setDifficulty("easy");
    lastFailedRequestRef.current = null;
    queueMicrotask(() => inputRef.current?.focus());
  }, [resetTimer]);

  const loadSession = useCallback(
    (sessionId: string) => {
      const selectedSession = sessions.find((session) => session.id === sessionId);
      if (!selectedSession) return;

      const runtimeMessages = toRuntimeMessages(selectedSession.messages);
      const loadedGoodCount = runtimeMessages.filter(
        (message) => message.role === "user" && isGoodResponse(message.content)
      ).length;

      inFlightRef.current?.abort();
      inFlightRef.current = null;
      resetTimer();
      lastTimerWarningRef.current = null;
      setIsTyping(false);
      setIsEvaluating(false);
      setError(null);
      setSummaryScores(null);
      setInterviewEnded(false);
      setInput("");
      setMessages(runtimeMessages);
      setGoodResponseCount(loadedGoodCount);
      setDifficulty(difficultyFromGoodCount(loadedGoodCount));
      setActiveSessionId(sessionId);
    },
    [sessions, resetTimer]
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      setSessions((prev) => {
        const next = prev.filter((session) => session.id !== sessionId);
        saveChatSessions(next);
        return next;
      });

      if (activeSessionId === sessionId) {
        resetInterview();
      }
    },
    [activeSessionId, resetInterview]
  );

  const createSessionIfNeeded = useCallback(
    (firstPrompt: string, nextMessages: ChatMessage[]) => {
      if (activeSessionId) return activeSessionId;

      const sessionId = crypto.randomUUID();
      const now = new Date().toISOString();
      const session: ChatSession = {
        id: sessionId,
        role: selectedRole,
        title: makeSessionTitle(firstPrompt),
        timestamp: now,
        messages: toSerializableMessages(nextMessages),
      };
      setSessions((prev) => [session, ...prev.filter((item) => item.id !== sessionId)]);
      setActiveSessionId(sessionId);
      return sessionId;
    },
    [activeSessionId, selectedRole]
  );

  const runAiTurn = useCallback(
    async (
      nextMessages: Array<{ role: "user" | "assistant"; content: string }>,
      mode: "interview" | "hint",
      difficultyOverride?: Difficulty
    ) => {
      inFlightRef.current?.abort();
      const controller = new AbortController();
      inFlightRef.current = controller;
      setIsTyping(true);
      setError(null);

      try {
        const result = await sendChatMessage(
          nextMessages,
          selectedRole,
          mode,
          controller.signal,
          difficultyOverride ?? difficulty
        );

        if (controller.signal.aborted) return false;

        if (result.ok) {
          const aiMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: result.content,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, aiMessage]);
          if (interviewMode && mode === "interview") {
            startTimer();
          }
          lastFailedRequestRef.current = null;
          return true;
        }

        if (result.error === "Request cancelled") return false;

        lastFailedRequestRef.current = { messages: nextMessages, mode };
        setError(result.error);
        return false;
      } finally {
        if (inFlightRef.current === controller) {
          setIsTyping(false);
          inFlightRef.current = null;
        }
      }
    },
    [selectedRole, interviewMode, startTimer, difficulty]
  );

  const submitUserMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || interviewEnded) return;

      resetTimer();
      lastTimerWarningRef.current = null;

      const isGood = isGoodResponse(trimmed);
      const nextGoodCount = goodResponseCount + (isGood ? 1 : 0);
      const nextDifficulty = difficultyFromGoodCount(nextGoodCount);
      setGoodResponseCount(nextGoodCount);
      setDifficulty(nextDifficulty);

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      const nextRuntimeMessages = [...messages, userMessage];
      createSessionIfNeeded(trimmed, nextRuntimeMessages);
      setMessages(nextRuntimeMessages);

      await runAiTurn(toApiMessages(nextRuntimeMessages), "interview", nextDifficulty);
    },
    [messages, interviewEnded, runAiTurn, resetTimer, createSessionIfNeeded, goodResponseCount]
  );

  const handleSend = useCallback(async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    await submitUserMessage(trimmed);
  }, [input, submitUserMessage]);

  const handleHint = useCallback(async () => {
    if (messages.length === 0 || isTyping || interviewEnded || isEvaluating) return;
    const apiMessages = [
      ...toApiMessages(messages),
      {
        role: "user" as const,
        content: "Please give me a concise hint for the latest question only.",
      },
    ];
    await runAiTurn(apiMessages, "hint");
  }, [interviewEnded, isTyping, isEvaluating, messages, runAiTurn]);

  const handleEndInterview = useCallback(async () => {
    if (messages.length === 0 || isTyping || interviewEnded || isEvaluating) return;
    resetTimer();
    lastTimerWarningRef.current = null;
    setIsEvaluating(true);
    setError(null);

    const result = await evaluateInterview(toApiMessages(messages), selectedRole);
    setIsEvaluating(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSummaryScores(result.scores);
    setInterviewEnded(true);
  }, [messages, isTyping, interviewEnded, isEvaluating, selectedRole, resetTimer]);

  const handlePresetPrompt = useCallback(
    async (prompt: string) => {
      if (isTyping || interviewEnded || isEvaluating) return;
      await submitUserMessage(prompt);
    },
    [interviewEnded, isTyping, isEvaluating, submitUserMessage]
  );

  const handleRetry = useCallback(async () => {
    const req = lastFailedRequestRef.current;
    if (!req) {
      setError(null);
      return;
    }
    await runAiTurn(req.messages, req.mode);
  }, [runAiTurn]);

  const toggleInterviewMode = useCallback(() => {
    setInterviewMode((prev) => {
      const next = !prev;
      if (!next) {
        resetTimer();
        lastTimerWarningRef.current = null;
        return next;
      }

      const lastMessage = messages[messages.length - 1];
      if (
        lastMessage &&
        lastMessage.role === "assistant" &&
        !isTyping &&
        !isEvaluating &&
        !interviewEnded
      ) {
        startTimer();
      }

      return next;
    });
  }, [messages, isTyping, isEvaluating, interviewEnded, resetTimer, startTimer]);

  if (summaryScores) {
    return <InterviewSummary scores={summaryScores} onNewInterview={resetInterview} />;
  }

  return (
    <>
      <div className="mt-3 flex min-h-0 flex-1 flex-col px-4 py-3 md:px-8 md:py-4">
        <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-4 lg:flex-row">
          <ChatHistorySidebar
            sessions={roleSessions}
            activeSessionId={activeSessionId}
            onLoadSession={loadSession}
            onNewSession={resetInterview}
            onDeleteSession={deleteSession}
          />

          <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border/70 bg-surface/80 p-4 shadow-sm md:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-gradient-to-r from-indigo-500/15 to-violet-500/15 px-2.5 py-1 text-xs font-medium text-foreground">
                Difficulty: {difficultyLabel(difficulty)}
              </span>
              {interviewMode && <InterviewTimer value={timerText} urgent={timeLeft <= 30 && timeLeft > 0} />}
            </div>

            <ScrollArea
              ref={scrollRef}
              className="min-h-0 flex-1 py-2 pr-2"
              role="log"
              aria-label="Chat messages"
              aria-busy={isTyping}
            >
              <div className="space-y-7" aria-live="polite">
                {messages.length === 0 && !isTyping ? (
                  <motion.div
                    className="rounded-2xl border border-dashed border-border/80 bg-muted/40 px-8 py-14 text-center"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
                  >
                    <p className="text-base font-medium tracking-tight text-muted-foreground">
                      Start the interview by introducing yourself or asking a question.
                    </p>
                    <p className="mt-3 text-sm text-muted-foreground/90">
                      Type your message below and press Enter to send. Press{" "}
                      <kbd className="rounded border border-border/90 bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground shadow-sm">
                        /
                      </kbd>{" "}
                      to focus the input. Use the role prompt buttons under the input to start.
                    </p>
                  </motion.div>
                ) : (
                  <>
                    {messages.map((msg) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        isBookmarked={bookmarkIds.has(msg.id)}
                        onToggleBookmark={
                          msg.role === "assistant" && isQuestionMessage(msg.content)
                            ? () => toggleBookmark(msg)
                            : undefined
                        }
                      />
                    ))}
                    <AnimatePresence initial={false} mode="sync">
                      {isTyping && (
                        <motion.div
                          key="assistant-typing"
                          layout
                          role="status"
                          aria-live="polite"
                          aria-label="Assistant is typing"
                          className="flex justify-start"
                          initial={{ opacity: 0, x: -12, y: 4 }}
                          animate={{ opacity: 1, x: 0, y: 0 }}
                          exit={{
                            opacity: 0,
                            y: -6,
                            transition: { duration: 0.2, ease: [0.4, 0, 0.2, 1] },
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                        >
                          <TypingIndicatorBubble />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <AnimatePresence>
                      {error && (
                        <ErrorAlert key="error" message={error} onRetry={handleRetry} />
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            </ScrollArea>

            <div className="mt-6 shrink-0 border-t border-border/70 pt-4">
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={actionButtonClass}
                  onClick={toggleInterviewMode}
                  aria-pressed={interviewMode}
                >
                  Interview Mode {interviewMode ? "On" : "Off"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={actionButtonClass}
                  onClick={() => setBookmarkModalOpen(true)}
                  aria-label={`Open saved questions, ${bookmarks.length} saved`}
                >
                  <Bookmark className="size-3.5" aria-hidden />
                  Saved ({bookmarks.length})
                </Button>

                {presetPrompts.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={actionButtonClass}
                    onClick={() => void handlePresetPrompt(prompt)}
                    disabled={isTyping || interviewEnded || isEvaluating}
                  >
                    {prompt}
                  </Button>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={actionButtonClass}
                  onClick={() => void handleHint()}
                  disabled={isTyping || interviewEnded || isEvaluating || messages.length === 0}
                >
                  Hint
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={actionButtonClass}
                  onClick={() => void handleEndInterview()}
                  disabled={isTyping || interviewEnded || isEvaluating}
                >
                  {isEvaluating ? "Evaluating..." : "End Interview"}
                </Button>
              </div>

              <ChatInput
                ref={inputRef}
                value={input}
                onChange={setInput}
                onSend={handleSend}
                onVoiceError={setError}
                disabled={isTyping || interviewEnded || isEvaluating}
                busy={isTyping || isEvaluating}
              />
            </div>
          </div>
        </div>
      </div>

      <BookmarkModal
        open={bookmarkModalOpen}
        items={bookmarks}
        onClose={() => setBookmarkModalOpen(false)}
        onRemove={removeBookmark}
      />
    </>
  );
}
