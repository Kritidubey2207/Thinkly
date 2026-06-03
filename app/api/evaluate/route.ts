import { NextRequest, NextResponse } from "next/server";
import type { InterviewRole, InterviewScorecard } from "@/types";
import { INTERVIEW_ROLES } from "@/lib/constants";

const UPSTREAM_TIMEOUT_MS = 15000;

type Message = { role: "user" | "assistant"; content: string };
type Provider = "xai" | "groq";

type ProviderConfig = {
  provider: Provider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

function isLikelyAnswer(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return false;

  // Non-answer control/request prompts that should not be scored as interview answers.
  const requestLike =
    /(^|\b)(ask|give|next|another|new|start)\b/.test(normalized) &&
    /\b(question|problem|challenge|interview|hint)\b/.test(normalized);

  if (requestLike) return false;
  if (/^(hint|skip|pass|next)$/i.test(normalized)) return false;
  return true;
}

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

function extractJsonObject(raw: string): string | null {
  const fenceMatch = raw.match(/```json\s*([\s\S]*?)\s*```/i);
  if (fenceMatch?.[1]) return fenceMatch[1].trim();
  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;
  return raw.slice(firstBrace, lastBrace + 1);
}

function clampScore(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function parseEvaluation(content: string): InterviewScorecard | null {
  const json = extractJsonObject(content);
  if (!json) return null;

  const tryParse = (raw: string): InterviewScorecard | null => {
    try {
      const parsed = JSON.parse(raw) as Partial<InterviewScorecard>;
      if (typeof parsed.feedback !== "string") return null;
      return {
        communication: clampScore(parsed.communication),
        technical: clampScore(parsed.technical),
        problemSolving: clampScore(parsed.problemSolving),
        feedback: parsed.feedback.trim(),
      };
    } catch {
      return null;
    }
  };

  // 1) Strict JSON
  const strict = tryParse(json);
  if (strict) return strict;

  // 2) JSON-like object fallback:
  // - unquoted keys: {communication: 70}
  // - trailing commas
  const normalized = json
    .replace(/([{,]\s*)([A-Za-z_][\w]*)\s*:/g, '$1"$2":')
    .replace(/,\s*([}\]])/g, "$1");

  const relaxed = tryParse(normalized);
  if (relaxed) return relaxed;

  // 3) Last-resort field extraction (still deterministic)
  const comm = normalized.match(/"communication"\s*:\s*([0-9]{1,3})/i);
  const tech = normalized.match(/"technical"\s*:\s*([0-9]{1,3})/i);
  const prob = normalized.match(/"problemSolving"\s*:\s*([0-9]{1,3})/i);
  const feedback = normalized.match(/"feedback"\s*:\s*"([^"]*)"/i);
  if (comm && tech && prob && feedback) {
    return {
      communication: clampScore(Number(comm[1])),
      technical: clampScore(Number(tech[1])),
      problemSolving: clampScore(Number(prob[1])),
      feedback: feedback[1].trim(),
    };
  }

  return null;
}

async function callProvider(
  cfg: ProviderConfig,
  messages: { role: string; content: string }[]
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const response = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.2,
        max_tokens: 500,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`${cfg.provider.toUpperCase()} API error: ${response.status} - ${errText}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new Error("Invalid response: missing assistant content");
    return content;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Upstream provider timeout");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      messages?: Message[];
      role?: InterviewRole;
    };

    if (!body.messages || !Array.isArray(body.messages) || !body.role) {
      return NextResponse.json(
        { error: "Invalid request: messages (array) and role are required" },
        { status: 400 }
      );
    }

    if (!INTERVIEW_ROLES.includes(body.role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    // Count only actual interview answers: user messages that come after at least
    // one assistant turn. This avoids treating "Ask me a React question" as an answer.
    let assistantSeen = false;
    const userMessages = body.messages.filter((message) => {
      if (message.role === "assistant") {
        assistantSeen = true;
        return false;
      }
      if (message.role !== "user") return false;
      return assistantSeen && isLikelyAnswer(message.content);
    });

    if (userMessages.length === 0) {
      return NextResponse.json({
        scores: {
          communication: 0,
          technical: 0,
          problemSolving: 0,
          feedback: "No answers submitted, so the score is 0 across all categories.",
        } satisfies InterviewScorecard,
      });
    }

    const providerConfig = resolveProviderConfig();
    if (!providerConfig) {
      return NextResponse.json(
        { error: "No API key configured. Set XAI_API_KEY or GROQ_API_KEY in .env.local" },
        { status: 503 }
      );
    }

    const systemPrompt = `You are a strict interviewer. Evaluate answers based on:
* clarity
* technical correctness
* depth

Rules:
* No answers -> score = 0
* Short vague answers -> 20-40
* Decent answers -> 40-70
* Strong answers -> 70-90

Return JSON:
{
communication: number,
technical: number,
problemSolving: number,
feedback: string
}

Return only JSON.`;

    const providerMessages = [
      { role: "system", content: systemPrompt },
      ...body.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    ];

    const raw = await callProvider(providerConfig, providerMessages);
    const parsed = parseEvaluation(raw);
    if (!parsed) {
      return NextResponse.json(
        { error: "Failed to parse evaluation JSON from model output." },
        { status: 502 }
      );
    }

    return NextResponse.json({ scores: parsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[api/evaluate]", message);
    if (message.toLowerCase().includes("timeout")) {
      return NextResponse.json({ error: message }, { status: 504 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
