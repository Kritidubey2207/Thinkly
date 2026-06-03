"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LandingScreen } from "@/components/landing-screen";
import { ChatScreen } from "@/components/chat-screen";
import { type InterviewRole } from "@/types";

export default function HomePage() {
  const [screen, setScreen] = useState<"landing" | "chat">("landing");
  const [selectedRole, setSelectedRole] = useState<InterviewRole | null>(null);

  const handleSelectRole = useCallback((role: InterviewRole) => {
    setSelectedRole(role);
    setScreen("chat");
  }, []);

  const handleBack = useCallback(() => {
    setScreen("landing");
    setSelectedRole(null);
  }, []);

  return (
    <main
      id="main-content"
      className="flex min-h-0 flex-1 flex-col"
      role="main"
      tabIndex={-1}
    >
      <AnimatePresence mode="wait">
        {screen === "landing" ? (
          <LandingScreen key="landing" onSelectRole={handleSelectRole} />
        ) : selectedRole ? (
          <ChatScreen
            key="chat"
            selectedRole={selectedRole}
            onBack={handleBack}
          />
        ) : null}
      </AnimatePresence>
    </main>
  );
}
