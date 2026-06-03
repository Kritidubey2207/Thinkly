import type {
  InterviewRole,
  Difficulty,
  InterviewScorecard,
} from "@/types";

type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatMode = "interview" | "hint";

export type ChatApiResponse =
  | { ok: true; content: string }
  | { ok: false; error: string };

export type EvaluateApiResponse =
  | { ok: true; scores: InterviewScorecard }
  | { ok: false; error: string };

const CLIENT_TIMEOUT_MS = 20_000;

export async function sendChatMessage(
  messages: ChatMessage[],
  role: InterviewRole,
  mode: ChatMode = "interview",
  externalSignal?: AbortSignal,
  difficulty: Difficulty = "medium"
): Promise<ChatApiResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      return { ok: false, error: "Request cancelled" };
    }
    externalSignal.addEventListener("abort", onExternalAbort);
  }

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, role, mode, difficulty }),
      signal: controller.signal
    });

    let data: { content?: string; error?: string } = {};
    try {
      data = (await res.json()) as { content?: string; error?: string };
    } catch {
      // API returned non-JSON response; fallback handled below.
    }

    if (!res.ok) {
      if (res.status === 429) {
        const retryAfter = res.headers.get("Retry-After");
        const msg =
          retryAfter && !Number.isNaN(Number(retryAfter))
            ? `Too many requests. Try again in ${retryAfter} seconds.`
            : (data.error ?? "Too many requests. Please slow down.");
        return { ok: false, error: msg };
      }
      return {
        ok: false,
        error: data.error ?? `Request failed (${res.status})`,
      };
    }

    if (!data.content) {
      return { ok: false, error: "No response from AI" };
    }

    return { ok: true, content: data.content };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      if (externalSignal?.aborted) {
        return { ok: false, error: "Request cancelled" };
      }
      return { ok: false, error: "Request timed out. Please try again." };
    }
    const message = err instanceof Error ? err.message : "Network error";
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function evaluateInterview(
  messages: ChatMessage[],
  role: InterviewRole
): Promise<EvaluateApiResponse> {
  try {
    const res = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, role }),
    });

    const data = (await res.json()) as {
      scores?: InterviewScorecard;
      error?: string;
    };

    if (!res.ok) {
      return { ok: false, error: data.error ?? `Request failed (${res.status})` };
    }

    if (!data.scores) {
      return { ok: false, error: "Invalid evaluation response." };
    }

    return { ok: true, scores: data.scores };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    return { ok: false, error: message };
  }
}
