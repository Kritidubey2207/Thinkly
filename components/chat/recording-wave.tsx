"use client";

import { motion } from "framer-motion";

type RecordingWaveProps = {
  bars?: number;
};

export function RecordingWave({ bars = 4 }: RecordingWaveProps) {
  return (
    <div className="flex h-4 items-end gap-0.5" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-current"
          animate={{ height: ["25%", "100%", "35%"] }}
          transition={{
            duration: 0.7,
            ease: "easeInOut",
            repeat: Infinity,
            repeatType: "loop",
            delay: i * 0.1,
          }}
        />
      ))}
    </div>
  );
}
