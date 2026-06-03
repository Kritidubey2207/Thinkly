"use client";

import { motion } from "framer-motion";
import { ChatContainer } from "@/components/chat";
import { ROLE_LABELS } from "@/lib/constants";
import type { InterviewRole } from "@/types";

type ChatScreenProps = {
  selectedRole: InterviewRole;
  onBack: () => void;
};

export function ChatScreen({ selectedRole, onBack }: ChatScreenProps) {
  return (
    <motion.div
      className="flex h-full flex-1 flex-col"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <header className="flex shrink-0 items-center justify-between border-b border-border/70 pb-5">
        <div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to role selection"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98]"
          >
            ← Back
          </button>
          <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-foreground">
            {ROLE_LABELS[selectedRole]} Interview
          </h2>
        </div>
      </header>

      <ChatContainer selectedRole={selectedRole} />
    </motion.div>
  );
}
