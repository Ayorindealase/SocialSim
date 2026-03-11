import { NextRequest } from "next/server";
import { openai } from "@/lib/openai";
import { auth } from "@clerk/nextjs/server";

export const runtime = "nodejs";
export const maxDuration = 60;

function sse(data: object): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return new Response(sse({ stage: "error", error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "text/event-stream" },
    });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return new Response(sse({ stage: "error", error: "Invalid form data" }), {
      status: 400,
      headers: { "Content-Type": "text/event-stream" },
    });
  }

  const audioFile = formData.get("audio") as File | null;
  const sessionId = formData.get("sessionId") as string | null;

  if (!audioFile || !sessionId) {
    return new Response(sse({ stage: "error", error: "Missing audio or sessionId" }), {
      status: 400,
      headers: { "Content-Type": "text/event-stream" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) =>
        controller.enqueue(encoder.encode(sse(data)));

      try {
        // ── Stage 1: Transcribe ──────────────────────────────────────────────
        send({ stage: "transcribing" });

        const transcription = await openai.audio.transcriptions.create({
          file: audioFile,
          model: "whisper-1",
          language: "en",
        });
        const transcript = transcription.text.trim();

        if (!transcript) {
          send({ stage: "error", error: "No speech detected" });
          controller.close();
          return;
        }

        // ── Stage 2: AI thinking ─────────────────────────────────────────────
        send({ stage: "thinking", transcript });

        // Fetch scenario prompt from Convex (with timeout + correct POST format)
        let scenarioPrompt =
          "You are a friendly conversational partner helping someone practice social skills. Respond naturally and concisely in 2-3 sentences.";

        try {
          const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL!;
          const convexSiteUrl = convexUrl.replace(".cloud", ".site");

          const ac = new AbortController();
          const timeout = setTimeout(() => ac.abort(), 3000);

          const sessionRes = await fetch(`${convexSiteUrl}/api/query`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              path: "sessions:getById",
              args: { id: sessionId },
              format: "json",
            }),
            signal: ac.signal,
          });
          clearTimeout(timeout);

          if (sessionRes.ok) {
            const sessionData = await sessionRes.json();
            const prompt = sessionData?.value?.scenario?.generatedPrompt;
            if (prompt) scenarioPrompt = prompt;
          }
        } catch {
          // Silently fall back to default prompt
        }

        const chatResponse = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: `${scenarioPrompt}\n\nStay in character. Keep replies to 2-3 sentences. This is a safe, private practice environment.`,
            },
            { role: "user", content: transcript },
          ],
          max_tokens: 200,
          temperature: 0.8,
        });

        const aiText = chatResponse.choices[0].message.content ?? "";

        // ── Stage 3: Generating speech ───────────────────────────────────────
        send({ stage: "speaking", aiText });

        const ttsResponse = await openai.audio.speech.create({
          model: "tts-1",
          voice: "alloy",
          input: aiText,
          response_format: "mp3",
        });

        const audioBuffer = Buffer.from(await ttsResponse.arrayBuffer());
        const audioBase64 = audioBuffer.toString("base64");

        // ── Done ─────────────────────────────────────────────────────────────
        send({ stage: "done", transcript, aiText, audioBase64 });
        controller.close();
      } catch (err) {
        console.error("Voice API error:", err);
        send({ stage: "error", error: "Voice processing failed" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
