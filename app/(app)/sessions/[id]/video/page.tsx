"use client";

import { use, useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { TavusVideoCall } from "@/components/TavusVideoCall";
import { Brain } from "lucide-react";

const CUSTOM_GREETINGS: Record<string, string> = {
  job_interview:
    "Hello! Please take a seat. I'm the hiring manager and I'm excited to meet you today. Whenever you're ready, we can get started.",
  social_gathering:
    "Hey, I don't think we've met! I'm just here enjoying the party — great crowd, right? What's your name?",
  conflict_resolution:
    "Oh hey — I'm really glad we got a chance to talk. I wanted to clear the air about what happened.",
  dating:
    "Hi! You must be here for our date — I'm so glad you came. Can I get you a coffee to start?",
  workplace:
    "Good morning, thanks for joining! Let's jump right in — I wanted to chat about a few things.",
  family:
    "Oh, there you are! We were just talking about you. How have you been lately? It feels like ages!",
  medical:
    "Good morning, please have a seat. I've had a chance to look over your file — what brings you in today?",
  retail:
    "Hi there, welcome in! Let me know if I can help you find anything — happy to assist!",
};

export default function VideoSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sessionId = id as Id<"sessions">;

  const session = useQuery(api.sessions.getById, { id: sessionId });
  const addMessage = useMutation(api.messages.add);
  const completeSession = useMutation(api.sessions.complete);
  const generateFeedback = useAction(api.feedback.generate);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationUrl, setConversationUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);

  // Prevent double-creating the conversation on React Strict Mode double-mount
  const createdRef = useRef(false);

  useEffect(() => {
    if (!session || createdRef.current) return;
    createdRef.current = true;

    const scenarioPrompt = session.scenario?.generatedPrompt;
    const scenarioType = session.scenario?.type;

    void (async () => {
      try {
        const res = await fetch("/api/tavus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            scenarioPrompt,
            scenarioType,
            customGreeting: scenarioType ? CUSTOM_GREETINGS[scenarioType] : undefined,
          }),
        });

        if (!res.ok) {
          const body = (await res.json()) as { error?: string };
          throw new Error(body.error ?? "Failed to start video session");
        }

        const data = (await res.json()) as {
          conversationId: string;
          conversationUrl: string;
        };
        setConversationId(data.conversationId);
        setConversationUrl(data.conversationUrl);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Failed to start video session"
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [session?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEnd = async () => {
    if (!conversationId || ending) return;
    setEnding(true);

    try {
      // End Tavus conversation and retrieve transcript
      const res = await fetch("/api/tavus", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId }),
      });

      const { transcript } = (await res.json()) as {
        transcript: { role: string; content: string }[];
      };

      // Persist transcript to Convex messages
      for (const msg of transcript) {
        await addMessage({
          sessionId,
          role: msg.role as "user" | "assistant",
          content: msg.content,
        });
      }

      await completeSession({ id: sessionId });
      await generateFeedback({ sessionId });
      router.push(`/feedback/${sessionId}`);
    } catch (err) {
      console.error("[VideoSession] End error:", err);
      // Best-effort: still complete session and show feedback
      try {
        await completeSession({ id: sessionId });
        await generateFeedback({ sessionId });
        router.push(`/feedback/${sessionId}`);
      } catch {
        setEnding(false);
      }
    }
  };

  // Loading state
  if (loading || session === undefined) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-5">
        <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg">
          <Brain size={28} className="text-white animate-pulse" />
        </div>
        <div className="text-center">
          <p className="font-bold text-slate-900 text-base">
            Setting up your video session…
          </p>
          <p className="text-sm text-slate-500 mt-1.5">
            Connecting to your AI conversation partner
          </p>
        </div>
        {/* Animated dots */}
        <div className="flex gap-1.5">
          {[0, 150, 300].map((d) => (
            <span
              key={d}
              className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"
              style={{ animationDelay: `${d}ms` }}
            />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4 px-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 border border-rose-200 flex items-center justify-center">
          <span className="text-rose-500 text-2xl">⚠</span>
        </div>
        <p className="font-semibold text-slate-900">Failed to start video session</p>
        <p className="text-sm text-rose-600 max-w-xs">{loadError}</p>
        <button
          onClick={() => router.back()}
          className="mt-2 text-sm text-slate-500 hover:text-slate-800 underline"
        >
          Go back
        </button>
      </div>
    );
  }

  const scenarioName =
    session?.scenario?.type
      ?.replace(/_/g, " ")
      .replace(/\b\w/g, (c: string) => c.toUpperCase()) ?? "Video Session";

  if (!conversationUrl) return null;

  return (
    <TavusVideoCall
      conversationUrl={conversationUrl}
      scenarioName={scenarioName}
      onEnd={handleEnd}
      ending={ending}
    />
  );
}
