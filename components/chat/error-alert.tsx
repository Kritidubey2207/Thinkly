"use client";

import { motion } from "framer-motion";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

type ErrorAlertProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-3 rounded-xl border border-destructive-border bg-destructive-bg px-4 py-3 transition-colors duration-200"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive-muted" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-destructive-fg">{message}</p>
        {onRetry && (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 h-8 gap-1.5 text-destructive-fg hover:bg-destructive-hover hover:text-destructive-fg"
            onClick={onRetry}
          >
            <RotateCcw className="size-3.5" />
            Retry
          </Button>
        )}
      </div>
    </motion.div>
  );
}
