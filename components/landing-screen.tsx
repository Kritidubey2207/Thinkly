"use client";

import type { ElementType } from "react";
import { motion } from "framer-motion";
import { Code2, Server, Binary, Brain, Container, Layers, Box } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INTERVIEW_ROLES, ROLE_LABELS } from "@/lib/constants";
import type { InterviewRole } from "@/types";

const ROLE_ICONS: Record<InterviewRole, ElementType> = {
  frontend: Code2,
  backend: Server,
  dsa: Binary,
  ml: Brain,
  devops: Container,
  fullstack: Layers,
  "system-design": Box,
};

type LandingScreenProps = {
  onSelectRole: (role: InterviewRole) => void;
};

export function LandingScreen({ onSelectRole }: LandingScreenProps) {
  return (
    <motion.div
      className="flex flex-1 flex-col items-center justify-center"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <section
        className="w-full max-w-2xl space-y-12 text-center"
        aria-labelledby="landing-title"
      >
        <div className="space-y-4">
          <motion.h1
            id="landing-title"
            className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.35 }}
          >
            Interviewer AI
          </motion.h1>
          <motion.p
            className="text-[17px] leading-relaxed text-muted-foreground sm:text-xl"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.35 }}
          >
            Practice real technical interviews
          </motion.p>
        </div>

        <motion.div
          className="flex flex-wrap justify-center gap-3"
          role="list"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.35 }}
        >
          {INTERVIEW_ROLES.map((roleId, i) => {
            const Icon = ROLE_ICONS[roleId];
            return (
              <motion.div
                key={roleId}
                role="listitem"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.03, duration: 0.3 }}
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="group h-auto gap-2 border-border/80 bg-surface-muted/80 py-4 px-6 text-[15px] font-medium text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-muted hover:text-foreground hover:shadow-[var(--shadow-landing)] active:translate-y-0 active:scale-[0.98]"
                  onClick={() => onSelectRole(roleId)}
                  aria-label={`Start ${ROLE_LABELS[roleId]} interview`}
                >
                  <Icon className="size-5 text-muted-foreground transition-colors duration-200 group-hover:text-foreground" aria-hidden />
                  {ROLE_LABELS[roleId]}
                </Button>
              </motion.div>
            );
          })}
        </motion.div>
      </section>
    </motion.div>
  );
}
