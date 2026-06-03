"use client";

import { motion, useReducedMotion } from "framer-motion";

const bubbleClass =
  "rounded-2xl border border-bubble-assistant-border bg-bubble-assistant px-4 py-3 shadow-sm transition-colors duration-200";

/** Inner bubble + dots — outer `motion.div` lives in `chat-container` for AnimatePresence. */
export function TypingIndicatorBubble() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex max-w-[85%] flex-col items-start gap-1.5">
      <div className={bubbleClass}>
        <div className="flex items-center gap-1.5 px-0.5 py-0.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-muted-foreground/80"
              animate={
                reduceMotion
                  ? { opacity: 0.75 }
                  : { y: [0, -5, 0], opacity: [0.45, 1, 0.45] }
              }
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.55,
                      repeat: Infinity,
                      repeatType: "loop",
                      ease: "easeInOut",
                      delay: i * 0.14,
                    }
              }
            />
          ))}
        </div>
      </div>
      <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
        Interviewer is typing…
      </span>
    </div>
  );
}
