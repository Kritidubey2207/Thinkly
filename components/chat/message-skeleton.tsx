"use client";

import { motion } from "framer-motion";

export function MessageSkeleton() {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label="Assistant is typing"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2 }}
      className="flex justify-start"
    >
      <div className="flex max-w-[85%] flex-col gap-2">
        <div className="rounded-2xl border border-border/60 bg-muted/50 px-4 py-3 transition-colors duration-200">
          <div className="flex flex-col gap-2">
            <div className="skeleton-shimmer h-3 max-w-[240px] rounded-md" />
            <div
              className="skeleton-shimmer h-3 max-w-[180px] rounded-md"
              style={{ animationDelay: "0.15s" }}
            />
            <div
              className="skeleton-shimmer h-3 max-w-[120px] rounded-md"
              style={{ animationDelay: "0.3s" }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
