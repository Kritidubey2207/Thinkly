import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_SECONDS = 120;

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(totalSeconds, 0);
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (safe % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function useInterviewTimer(durationSeconds = DEFAULT_SECONDS) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = useCallback(() => {
    if (!intervalRef.current) return;
    clearInterval(intervalRef.current);
    intervalRef.current = null;
  }, []);

  const reset = useCallback(() => {
    clear();
    setTimeLeft(durationSeconds);
    setWarningMessage(null);
  }, [clear, durationSeconds]);

  const start = useCallback(() => {
    clear();
    setTimeLeft(durationSeconds);
    setWarningMessage(null);

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next === 30) {
          setWarningMessage("\u26A0\uFE0F Only 30 seconds remaining!");
        }
        if (next <= 0) {
          clear();
          setWarningMessage("\u23F0 Time's up!");
          return 0;
        }
        return next;
      });
    }, 1000);
  }, [clear, durationSeconds]);

  useEffect(() => () => clear(), [clear]);

  const formatted = useMemo(() => formatMmSs(timeLeft), [timeLeft]);

  return {
    timeLeft,
    formatted,
    warningMessage,
    start,
    reset,
    clear,
  };
}
