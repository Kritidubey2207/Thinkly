"use client";

type InterviewTimerProps = {
  value: string;
  urgent?: boolean;
};

export function InterviewTimer({ value, urgent = false }: InterviewTimerProps) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${
        urgent
          ? "border-amber-400/60 bg-amber-500/10 text-amber-700 dark:text-amber-200"
          : "border-border/70 bg-background/60 text-foreground"
      }`}
    >
      <span className="text-[11px] uppercase tracking-wide opacity-80">Timer</span>
      {value}
    </div>
  );
}
