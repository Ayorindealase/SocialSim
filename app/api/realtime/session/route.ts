import { NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";

export const runtime = "nodejs";
export const maxDuration = 30;

type ConvexQueryResult<T> = { value?: T };
type ConvexSession = {
  status: "active" | "completed" | "abandoned";
  scenario?: { generatedPrompt?: string } | null;
};

async function getSessionPrompt(sessionId: string): Promise<string> {
  const fallback =
    "You are a realistic conversation partner helping an autistic adult practice social skills.";

  try {
    const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
    if (!convexUrl) return fallback;

    const convexSiteUrl = convexUrl.replace(".cloud", ".site");
    const response = await fetch(`${convexSiteUrl}/api/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: "sessions:getById",
        args: { id: sessionId },
        format: "json",
      }),
    });

    if (!response.ok) return fallback;
    const data = (await response.json()) as ConvexQueryResult<ConvexSession | null>;
    const session = data.value;
    if (!session || session.status !== "active") return fallback;

    return session.scenario?.generatedPrompt ?? fallback;
  } catch {
    return fallback;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const sessionId = body?.sessionId as string | undefined;

    if (!sessionId) {
      return Response.json({ error: "Missing sessionId" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "OPENAI_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const scenarioPrompt = await getSessionPrompt(sessionId);
    const instructions = `${scenarioPrompt}

Realtime behavior rules:
- Stay in character for this scenario at all times.
- Speak naturally like a real person in this context.
- Keep pacing calm and natural; do not rush.
- Prioritize answering the user's direct request first.
- Ask follow-up questions only when they help after answering.
- Default language is English.
- Only switch to another language if the user explicitly asks for that language.
- Keep responses concise by default (1-4 short sentences), unless the user asks for detail.
- If the user interrupts, smoothly continue from the new turn.
- This is a safe private practice environment.`;

    const realtimeModel = process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime";
    const inputTranscriptionModel =
      process.env.OPENAI_REALTIME_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe";

    const openaiResponse = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: realtimeModel,
        voice: "alloy",
        modalities: ["audio", "text"],
        instructions,
        temperature: 0.8,
        input_audio_transcription: { model: inputTranscriptionModel },
        turn_detection: {
          type: "server_vad",
          create_response: true,
          interrupt_response: false,
          threshold: 0.5,
          prefix_padding_ms: 250,
          silence_duration_ms: 650,
        },
      }),
    });

    const openaiData = (await openaiResponse.json().catch(() => ({}))) as {
      error?: { message?: string };
      client_secret?: { value?: string; expires_at?: number };
      model?: string;
    };

    if (!openaiResponse.ok || !openaiData.client_secret?.value) {
      return Response.json(
        {
          error:
            openaiData.error?.message ??
            `OpenAI realtime session failed (${openaiResponse.status})`,
        },
        { status: 502 }
      );
    }

    return Response.json({
      clientSecret: openaiData.client_secret.value,
      expiresAt: openaiData.client_secret.expires_at,
      model: openaiData.model ?? realtimeModel,
      transcriptionModel: inputTranscriptionModel,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create realtime session";
    return Response.json({ error: message }, { status: 500 });
  }
}
