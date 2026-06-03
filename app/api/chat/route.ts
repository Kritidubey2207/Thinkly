import { NextRequest, NextResponse } from "next/server";
import type { InterviewRole, Difficulty } from "@/types";
import { INTERVIEW_ROLES, ROLE_LABELS } from "@/lib/constants";

const UPSTREAM_TIMEOUT_MS = 15000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const ipRequestLog = new Map<string, number[]>();
const MAX_TRACKED_IPS = 5000;

/** Prevent unbounded memory growth in long-lived Node processes (dev / single instance). */
function pruneStaleRateLimitEntries(now: number): void {
  if (ipRequestLog.size <= MAX_TRACKED_IPS) return;
  const cutoff = now - RATE_LIMIT_WINDOW_MS * 2;
  for (const [ip, timestamps] of ipRequestLog.entries()) {
    const kept = timestamps.filter((ts) => ts > cutoff);
    if (kept.length === 0) ipRequestLog.delete(ip);
    else ipRequestLog.set(ip, kept);
  }
}

function buildSystemPrompt(role: InterviewRole): string {
  const roleLabel = ROLE_LABELS[role];
  return `You are a strict but helpful technical interviewer for a ${roleLabel} interview.

Behavior rules:
- Be direct and high-standard, but respectful.
- Ask practical, role-relevant interview questions.
- Briefly evaluate each answer (what is good, what is missing).
- Probe deeply if answers are vague.
- Do not reveal full solutions unless explicitly asked; prefer hints.
- Keep replies concise and structured.
- Maintain continuity with the previous conversation context.
- If this is the first turn, ask one strong opening interview question.`;
}

function buildDifficultyInstruction(
  difficulty: Difficulty,
  role: InterviewRole
): string {
  const roleLabel = ROLE_LABELS[role];
  switch (difficulty) {
    case "easy":
      return `Difficulty: EASY. Ask an easy ${roleLabel.toUpperCase()} interview question. Keep it foundational and clear.`;
    case "hard":
      return `Difficulty: HARD. Ask a HARD ${roleLabel.toUpperCase()} question with edge cases, trade-offs, and deeper probing.`;
    default:
      return `Difficulty: MEDIUM. Ask a medium-depth ${roleLabel.toUpperCase()} interview question with practical follow-ups.`;
  }
}

function buildModeInstruction(mode: "interview" | "hint"): string {
  if (mode === "hint") {
    return "Give a concise hint only. Do not provide the full solution. Keep it to 1-3 short bullet points.";
  }

  return "Continue the interview naturally: ask one focused follow-up question and include brief feedback on the candidate's latest response.";
}

type Message = { role: "user" | "assistant"; content: string };

type ChatRequestBody = {
  messages: Message[];
  role: InterviewRole;
  mode?: "interview" | "hint";
  difficulty?: Difficulty;
};

type Provider = "xai" | "groq";

type ProviderConfig = {
  provider: Provider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

function resolveProviderConfig(): ProviderConfig | null {
  if (process.env.XAI_API_KEY) {
    return {
      provider: "xai",
      apiKey: process.env.XAI_API_KEY,
      baseUrl: "https://api.x.ai/v1",
      model: "grok-4-1-fast-non-reasoning",
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      apiKey: process.env.GROQ_API_KEY,
      baseUrl: "https://api.groq.com/openai/v1",
      model: "llama-3.3-70b-versatile",
    };
  }
  return null;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  pruneStaleRateLimitEntries(now);
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipRequestLog.get(ip) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000)
    );
    ipRequestLog.set(ip, recent);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  ipRequestLog.set(ip, recent);
  return { allowed: true };
}

async function callProvider(
  cfg: ProviderConfig,
  messages: { role: string; content: string }[]
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.7,
        max_tokens: 512
      }),
      signal: controller.signal
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Upstream provider timeout");
    }
    throw new Error("Network error while contacting AI provider");
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`${cfg.provider.toUpperCase()} API error: ${response.status} - ${errText}`);
  }

  let data: { choices?: Array<{ message?: { content?: string } }> };
  try {
    data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  } catch {
    throw new Error("Invalid JSON response from AI provider");
  }

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("Invalid response: missing assistant content");
  }

  return content;
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rateLimit = checkRateLimit(ip);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down and try again." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimit.retryAfterSeconds ?? 1)
          }
        }
      );
    }

    const body = (await request.json()) as ChatRequestBody;

    if (!body.messages || !Array.isArray(body.messages) || !body.role) {
      return NextResponse.json(
        { error: "Invalid request: messages (array) and role are required" },
        { status: 400 }
      );
    }

    const role = body.role as InterviewRole;
    if (!INTERVIEW_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    const mode = body.mode ?? "interview";
    const validModes: Array<"interview" | "hint"> = [
      "interview",
      "hint",
    ];
    if (!validModes.includes(mode)) {
      return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
    }

    const rawDiff = body.difficulty ?? "medium";
    const difficulty: Difficulty =
      rawDiff === "easy" || rawDiff === "medium" || rawDiff === "hard"
        ? rawDiff
        : "medium";

    const systemPrompt = buildSystemPrompt(role);
    const apiMessages = [
      { role: "system" as const, content: systemPrompt },
      { role: "system" as const, content: buildModeInstruction(mode) },
      { role: "system" as const, content: buildDifficultyInstruction(difficulty, role) },
      ...body.messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    const providerConfig = resolveProviderConfig();
    if (!providerConfig) {
      return NextResponse.json(
        {
          error:
            "No API key configured. Set XAI_API_KEY or GROQ_API_KEY in .env.local"
        },
        { status: 503 }
      );
    }

    const content = await callProvider(providerConfig, apiMessages);
    return NextResponse.json({ content });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/chat]", message);
    if (message.toLowerCase().includes("timeout")) {
      return NextResponse.json({ error: message }, { status: 504 });
    }
    if (message.toLowerCase().includes("invalid response")) {
      return NextResponse.json({ error: message }, { status: 502 });
    }
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
