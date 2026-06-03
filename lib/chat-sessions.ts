import type { ChatMessage, InterviewRole } from "@/types";

export const CHAT_SESSIONS_STORAGE_KEY = "thinklylab-chat-sessions";
const MAX_SESSIONS = 20;

export type ChatSession = {
  id: string;
  role: InterviewRole;
  title: string;
  timestamp: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: string;
  }>;
};

export function loadChatSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CHAT_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (session): session is ChatSession =>
        typeof session === "object" &&
        session !== null &&
        typeof (session as ChatSession).id === "string" &&
        typeof (session as ChatSession).title === "string" &&
        typeof (session as ChatSession).timestamp === "string" &&
        Array.isArray((session as ChatSession).messages)
    );
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(
      CHAT_SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS))
    );
  } catch {
    /* ignore quota */
  }
}

export function toRuntimeMessages(
  messages: ChatSession["messages"]
): ChatMessage[] {
  return messages.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    timestamp: new Date(message.timestamp),
  }));
}
