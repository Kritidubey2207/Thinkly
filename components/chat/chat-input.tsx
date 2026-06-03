"use client";

import * as React from "react";
import { Mic, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecordingWave } from "./recording-wave";

type ChatInputProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onVoiceError?: (message: string) => void;
  disabled?: boolean;
  /** Waiting for assistant response */
  busy?: boolean;
  placeholder?: string;
};

type SpeechRecognitionResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionError = {
  error: string;
};

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    webkitSpeechRecognition?: SpeechRecognitionCtor;
    SpeechRecognition?: SpeechRecognitionCtor;
  }
}

export const ChatInput = React.forwardRef<HTMLTextAreaElement, ChatInputProps>(
  function ChatInput(
    {
      value,
      onChange,
      onSend,
      onVoiceError,
      disabled = false,
      busy = false,
      placeholder = "Type your message...",
    },
    ref
  ) {
    const internalRef = React.useRef<HTMLTextAreaElement | null>(null);
    const recognitionRef = React.useRef<BrowserSpeechRecognition | null>(null);
    const [isRecording, setIsRecording] = React.useState(false);
    const [voiceSupported, setVoiceSupported] = React.useState(false);

    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        internalRef.current = node;
        if (!ref) return;
        if (typeof ref === "function") {
          ref(node);
        } else {
          ref.current = node;
        }
      },
      [ref]
    );

    React.useEffect(() => {
      setVoiceSupported(
        Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
      );
    }, []);

    React.useEffect(() => {
      const el = internalRef.current;
      if (!el) return;
      el.style.height = "0px";
      const nextHeight = Math.min(el.scrollHeight, 160);
      el.style.height = `${nextHeight}px`;
    }, [value]);

    React.useEffect(() => {
      return () => {
        recognitionRef.current?.stop();
      };
    }, []);

    const stopRecording = React.useCallback(() => {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsRecording(false);
    }, []);

    const startRecording = React.useCallback(() => {
      const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Ctor) {
        onVoiceError?.("Voice input is not supported in this browser.");
        return;
      }

      const recognition = new Ctor();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() ?? "";
        if (!transcript) return;
        onChange(value.trim() ? `${value.trim()} ${transcript}` : transcript);
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          onVoiceError?.("Microphone permission denied. Please allow mic access.");
        } else {
          onVoiceError?.("Voice input failed. Please try again.");
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    }, [onChange, onVoiceError, value]);

    const toggleRecording = React.useCallback(() => {
      if (disabled || busy || !voiceSupported) return;
      if (isRecording) {
        stopRecording();
      } else {
        startRecording();
      }
    }, [busy, disabled, isRecording, startRecording, stopRecording, voiceSupported]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        onSend();
      }
    };

    return (
      <div className="relative flex items-end gap-2" aria-busy={busy}>
        {busy ? (
          <span className="sr-only" aria-live="polite">
            Waiting for assistant reply.
          </span>
        ) : null}

        <textarea
          ref={setRefs}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          rows={1}
          className="max-h-40 min-h-10 flex-1 resize-none overflow-y-auto rounded-lg border border-input-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-[box-shadow,border-color,transform] duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background focus:shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_55%,transparent)]"
          aria-label="Message input"
        />

        <Button
          type="button"
          size="icon"
          variant="outline"
          className={`shrink-0 transition-all duration-200 hover:-translate-y-px hover:shadow-sm ${
            isRecording ? "border-indigo-400/45 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300" : ""
          }`}
          onClick={toggleRecording}
          disabled={disabled || busy || !voiceSupported}
          aria-label={isRecording ? "Stop recording" : "Start voice input"}
          aria-pressed={isRecording}
        >
          {isRecording ? <RecordingWave /> : <Mic className="size-4" />}
        </Button>

        <Button
          size="icon"
          className="shrink-0 transition-all duration-200 hover:-translate-y-px hover:shadow-sm active:scale-[0.98]"
          onClick={onSend}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
        >
          <Send className="size-4" />
        </Button>
      </div>
    );
  }
);

ChatInput.displayName = "ChatInput";
