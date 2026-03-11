"use client";

import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { RealtimeVoiceChat } from "@/components/RealtimeVoiceChat";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Brain, Loader2 } from "lucide-react";
import { use } from "react";

export default function VoiceSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sessionId = id as Id<"sessions">;
  const session = useQuery(api.sessions.getById, { id: sessionId });
  const messages = useQuery(api.messages.list, { sessionId });
  const completeSession = useMutation(api.sessions.complete);
  const generateFeedback = useAction(api.feedback.generate);

  const [completing, setCompleting] = useState(false);

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await completeSession({ id: sessionId });
      await generateFeedback({ sessionId });
      router.push(`/feedback/${sessionId}`);
    } catch (err) {
      console.error(err);
      setCompleting(false);
    }
  };

  if (!session) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <Loader2 size={20} className="text-gray-300 animate-spin" />
      </div>
    );
  }

  if (completing) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center shadow-brand-md">
          <Brain size={28} className="text-white animate-pulse" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-gray-800">Analyzing your session…</p>
          <p className="text-sm text-gray-400 mt-1">
            Generating personalised feedback
          </p>
        </div>
      </div>
    );
  }

  const scenarioName = session.scenario?.type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());

  const lastMessages = (messages ?? []).slice(-6);

  return (
    <div className="flex flex-col h-[calc(100vh-48px)] max-w-6xl mx-auto">
      {/* Header */}
      <div className="surface-card rounded-2xl px-5 py-3.5 flex items-center justify-between shrink-0 mb-3">
        <div className="flex items-center gap-3.5">
          <Link
            href={`/sessions/${sessionId}`}
            className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:border-slate-300 transition-all"
          >
            <ArrowLeft size={15} />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{scenarioName}</h1>
            <p className="text-[11px] text-slate-500 mt-0.5">Live Voice Session</p>
          </div>
        </div>
        <button
          onClick={handleComplete}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
        >
          End session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-3 flex-1 min-h-0">
        {/* Transcript (last few messages) */}
        <div className="surface-card rounded-2xl overflow-y-auto px-6 py-5 space-y-3 scrollbar-hide">
        {lastMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-10">
            <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center mb-3 shadow-brand-sm">
              <Brain size={20} className="text-white" />
            </div>
            <p className="text-sm font-semibold text-slate-700 mb-1">
              Ready to talk
            </p>
            <p className="text-xs text-slate-500 max-w-[220px]">
              Start live voice below and talk naturally. You can interrupt just like a real conversation.
            </p>
          </div>
        ) : (
          lastMessages.map((msg: (typeof lastMessages)[number]) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg._id}
                className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shrink-0">
                    <Brain size={12} className="text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[72%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? "bg-slate-900 text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm"
                  }`}
                >
                  <p className="text-[10px] font-semibold opacity-50 mb-1">
                    {isUser ? "You" : "AI"}
                  </p>
                  <p className="text-sm leading-relaxed">{msg.content}</p>
                </div>
              </div>
            );
          })
        )}
        </div>

        {/* Voice recorder section */}
        <div className="surface-card rounded-2xl px-5 py-6 flex flex-col">
          <p className="eyebrow mb-1">Voice Controls</p>
          <p className="text-sm text-slate-500 mb-4">
            Keep your tone natural and pause briefly after each turn.
          </p>
          <RealtimeVoiceChat
            sessionId={sessionId}
            disabled={session.status !== "active"}
          />
        </div>
      </div>
    </div>
  );
}
