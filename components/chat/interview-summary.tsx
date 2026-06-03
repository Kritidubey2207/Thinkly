"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { InterviewScorecard } from "@/types";

type InterviewSummaryProps = {
  scores: InterviewScorecard;
  onNewInterview: () => void;
};

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="tabular-nums text-muted-foreground">{value}</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${value} out of 100`}
      >
        <motion.div
          className="h-full rounded-full bg-foreground/80 dark:bg-foreground/70"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
        />
      </div>
    </div>
  );
}

export function InterviewSummary({ scores, onNewInterview }: InterviewSummaryProps) {
  return (
    <motion.div
      className="flex min-h-0 flex-1 flex-col py-6"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <div className="rounded-2xl border border-border/80 bg-muted/30 p-6 shadow-sm">
        <h3 className="text-lg font-semibold tracking-tight text-foreground">
          Interview scorecard
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Snapshot based on your replies in this session.
        </p>

        <div className="mt-6 space-y-5">
          <ScoreRow label="Communication" value={scores.communication} />
          <ScoreRow label="Technical" value={scores.technical} />
          <ScoreRow label="Problem solving" value={scores.problemSolving} />
        </div>

        <p className="mt-6 text-[15px] leading-relaxed text-foreground/90">
          {scores.feedback}
        </p>

        <Button
          type="button"
          variant="outline"
          className="mt-6 w-full border-border/70 bg-surface-muted/60 sm:w-auto"
          onClick={onNewInterview}
        >
          Start new interview
        </Button>
      </div>
    </motion.div>
  );
}
