"use client";

import { useState, useEffect, memo } from "react";
import { motion } from "framer-motion";
import { Copy, Check, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type ChatMessage } from "@/types";

const fadeSlideVariants = {
  user: {
    initial: { opacity: 0, x: 12, y: 4 },
    animate: { opacity: 1, x: 0, y: 0 },
  },
  assistant: {
    initial: { opacity: 0, x: -12, y: 4 },
    animate: { opacity: 1, x: 0, y: 0 },
  },
};

const springTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 30,
};

function formatTimestamp(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

type MessageBubbleProps = {
  message: ChatMessage;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
};

function MessageBubbleInner({
  message,
  isBookmarked = false,
  onToggleBookmark,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
  };

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const isUser = message.role === "user";
  const variants = isUser ? fadeSlideVariants.user : fadeSlideVariants.assistant;

  return (
    <motion.div
      initial={variants.initial}
      animate={variants.animate}
      transition={springTransition}
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`group flex max-w-[88%] flex-col gap-2 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`flex items-end gap-1 ${
            isUser ? "flex-row-reverse" : "flex-row"
          }`}
        >
          <div
            className={`rounded-2xl px-5 py-4 shadow-[0_6px_22px_color-mix(in_oklab,var(--shadow-color)_45%,transparent)] transition-colors duration-200 md:max-w-[92%] ${
              isUser
                ? "border border-indigo-400/25 bg-gradient-to-br from-indigo-500/20 via-indigo-500/12 to-violet-500/12 text-bubble-user-fg"
                : "border border-bubble-assistant-border bg-gradient-to-br from-muted/95 via-muted/80 to-indigo-500/10 text-bubble-assistant-fg"
            }`}
          >
            <p className="text-base leading-[1.75] tracking-[-0.01em] whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-0.5">
            {!isUser && onToggleBookmark && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 opacity-40 transition-all duration-200 hover:opacity-100 hover:bg-muted/80 group-hover:opacity-70"
                onClick={onToggleBookmark}
                aria-label={isBookmarked ? "Remove bookmark" : "Bookmark question"}
                aria-pressed={isBookmarked}
              >
                <Bookmark
                  className={`size-3.5 ${
                    isBookmarked
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground"
                  }`}
                  aria-hidden
                />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 opacity-40 transition-all duration-200 hover:opacity-100 hover:bg-muted/80 group-hover:opacity-70"
              onClick={handleCopy}
              aria-label={copied ? "Copied" : "Copy message"}
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-400" aria-hidden />
              ) : (
                <Copy className="size-3.5 text-muted-foreground" aria-hidden />
              )}
            </Button>
          </div>
        </div>
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
    </motion.div>
  );
}

export const MessageBubble = memo(MessageBubbleInner);
