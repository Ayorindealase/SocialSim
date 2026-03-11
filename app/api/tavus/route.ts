import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

const TAVUS_API_KEY = process.env.TAVUS_API_KEY!;
const TAVUS_BASE = "https://tavusapi.com";

// In-memory persona cache for the process lifetime.
// Set TAVUS_PERSONA_ID in .env.local to persist across restarts.
let cachedPersonaId: string | null = null;
let cachedReplicaId: string | null = null;

async function getOrCreatePersona(): Promise<string> {
  if (process.env.TAVUS_PERSONA_ID) return process.env.TAVUS_PERSONA_ID;
  if (cachedPersonaId) return cachedPersonaId;

  const res = await fetch(`${TAVUS_BASE}/v2/personas`, {
    method: "POST",
    headers: {
      "x-api-key": TAVUS_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      persona_name: "SocialSim Coach",
      system_prompt:
        "You are a realistic conversational partner helping someone practice real-world social skills. Stay in character for your assigned scenario. Be natural, warm, and authentic. Keep responses concise — 1-3 sentences typically. React naturally to what the user says. This is a safe, private practice environment.",
      pipeline_mode: "full",
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to create Tavus persona: ${err}`);
  }

  const data = (await res.json()) as { persona_id: string };
  cachedPersonaId = data.persona_id;
  console.log(
    `[Tavus] Created persona: ${cachedPersonaId}. Add TAVUS_PERSONA_ID=${cachedPersonaId} to .env.local to reuse.`
  );
  return cachedPersonaId;
}

type TavusReplica = {
  replica_id: string;
  status?: string;
};

async function getReplicaId(): Promise<string> {
  if (process.env.TAVUS_REPLICA_ID) return process.env.TAVUS_REPLICA_ID;
  if (cachedReplicaId) return cachedReplicaId;

  const res = await fetch(`${TAVUS_BASE}/v2/replicas`, {
    headers: {
      "x-api-key": TAVUS_API_KEY,
    },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to list Tavus replicas: ${err}`);
  }

  const data = (await res.json()) as { data?: TavusReplica[] };
  const replicas = data.data ?? [];

  const preferred =
    replicas.find((r) =>
      ["ready", "completed", "active", "trained"].includes(
        (r.status ?? "").toLowerCase()
      )
    ) ?? replicas[0];

  if (!preferred?.replica_id) {
    throw new Error(
      "No Tavus replica found. Create one in Tavus or set TAVUS_REPLICA_ID in .env.local."
    );
  }

  cachedReplicaId = preferred.replica_id;
  return cachedReplicaId;
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sessionId, scenarioPrompt, scenarioType, customGreeting } =
    (await req.json()) as {
      sessionId?: string;
      scenarioPrompt?: string;
      scenarioType?: string;
      customGreeting?: string;
    };

  if (!TAVUS_API_KEY) {
    return NextResponse.json(
      { error: "TAVUS_API_KEY is not configured" },
      { status: 500 }
    );
  }

  try {
    const personaId = await getOrCreatePersona();
    const replicaId = await getReplicaId();

    const body: Record<string, unknown> = {
      persona_id: personaId,
      replica_id: replicaId,
      conversation_name: `SocialSim – ${scenarioType ?? sessionId ?? "session"}`,
      conversational_context:
        scenarioPrompt ??
        "You are a friendly conversational partner helping someone practice social skills.",
      properties: {
        max_call_duration: 3600,
        participant_left_timeout: 60,
        enable_recording: false,
        apply_greenscreen: false,
      },
    };

    if (customGreeting) {
      body.custom_greeting = customGreeting;
    }

    const res = await fetch(`${TAVUS_BASE}/v2/conversations`, {
      method: "POST",
      headers: {
        "x-api-key": TAVUS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      if (err.includes("Invalid replica_uuid") || err.includes("Invalid replica_id")) {
        throw new Error(
          "Tavus replica is invalid. Set a valid TAVUS_REPLICA_ID in .env.local or create a new Tavus replica."
        );
      }
      throw new Error(`Tavus API error: ${err}`);
    }

    const data = (await res.json()) as {
      conversation_id: string;
      conversation_url: string;
    };

    return NextResponse.json({
      conversationId: data.conversation_id,
      conversationUrl: data.conversation_url,
    });
  } catch (err) {
    console.error("[Tavus] Create conversation error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create video session" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { conversationId } = (await req.json()) as { conversationId: string };

  try {
    // End the conversation
    await fetch(`${TAVUS_BASE}/v2/conversations/${conversationId}/end`, {
      method: "POST",
      headers: { "x-api-key": TAVUS_API_KEY },
    });

    // Poll for transcript (up to 20s)
    type TranscriptEntry = { role: string; content: string };
    let transcript: TranscriptEntry[] = [];

    for (let attempt = 0; attempt < 10; attempt++) {
      await new Promise((r) => setTimeout(r, 2000));

      const convRes = await fetch(
        `${TAVUS_BASE}/v2/conversations/${conversationId}`,
        { headers: { "x-api-key": TAVUS_API_KEY } }
      );

      if (convRes.ok) {
        const data = (await convRes.json()) as {
          status?: string;
          transcript?: TranscriptEntry[];
        };
        if (data.transcript && data.transcript.length > 0) {
          transcript = data.transcript.map((t) => ({
            role: t.role === "replica" ? "assistant" : "user",
            content: t.content,
          }));
          break;
        }
      }
    }

    return NextResponse.json({ transcript });
  } catch (err) {
    console.error("[Tavus] End conversation error:", err);
    return NextResponse.json({ transcript: [] });
  }
}
