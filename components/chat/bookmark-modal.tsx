"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BookmarkedQuestion } from "@/lib/bookmarks";

type BookmarkModalProps = {
  open: boolean;
  items: BookmarkedQuestion[];
  onClose: () => void;
  onRemove: (id: string) => void;
};

export function BookmarkModal({
  open,
  items,
  onClose,
  onRemove,
}: BookmarkModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[min(85vh,520px)] w-full max-w-lg flex-col rounded-2xl border border-border/80 bg-surface-muted/95 p-4 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-3">
          <h2 id="bookmark-modal-title" className="text-base font-semibold text-foreground">
            Saved Questions ({items.length})
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="size-4" />
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Only AI question messages are saved here.
        </p>
        <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {items.length === 0 ? (
            <li className="py-8 text-center text-sm text-muted-foreground">
              No bookmarks yet. Use the bookmark icon on an AI message.
            </li>
          ) : (
            items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-border/60 bg-background/50 px-3 py-2.5"
              >
                <p className="line-clamp-4 text-[13px] leading-relaxed text-foreground">
                  {item.content}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(item.savedAt).toLocaleString(undefined, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => onRemove(item.id)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
