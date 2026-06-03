"use client";

import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type ChatSession } from "@/lib/chat-sessions";

type ChatHistorySidebarProps = {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onLoadSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
};

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ChatHistorySidebar({
  sessions,
  activeSessionId,
  onLoadSession,
  onNewSession,
  onDeleteSession,
}: ChatHistorySidebarProps) {
  return (
    <aside className="w-full shrink-0 rounded-xl border border-border/70 bg-surface-muted/40 p-3 lg:w-80 lg:self-stretch">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">History</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onNewSession}
          className="h-8 px-2.5 text-xs transition-all duration-200 hover:-translate-y-px hover:shadow-sm"
        >
          New
        </Button>
      </div>

      {sessions.length === 0 ? (
        <p className="text-xs text-muted-foreground">No saved sessions yet.</p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1 lg:h-[calc(100vh-240px)] lg:flex-col lg:overflow-y-auto lg:pr-1">
          {sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            return (
              <motion.div
                key={session.id}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                className={`group min-w-[200px] rounded-lg border px-3 py-2 transition-colors duration-200 lg:min-w-0 ${
                  isActive
                    ? "border-border bg-muted text-foreground"
                    : "border-border/70 bg-background/30 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadSession(session.id)}
                    className="min-w-0 text-left"
                  >
                    <p className="truncate text-xs font-medium">{session.title}</p>
                    <p className="mt-1 text-[11px] opacity-80">
                      {formatTimestamp(session.timestamp)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label="Delete session"
                    className="rounded p-1 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
