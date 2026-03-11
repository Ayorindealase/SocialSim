"use client";

import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ChatInterface } from "@/components/ChatInterface";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Mic,
  CheckCircle2,
  XCircle,
  Loader2,
  Brain,
} from "lucide-react";
import { use } from "react";

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: "text-green-600 bg-green-50",
  intermediate: "text-amber-600 bg-amber-50",
  advanced: "text-red-600 bg-red-50",
};

export default function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sessionId = id as Id<"sessions">;
  const session = useQuery(api.sessions.getById, { id: sessionId });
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

  const difficultyClass =
    DIFFICULTY_COLORS[session.scenario?.difficulty ?? ""] ??
    "text-gray-600 bg-gray-50";

  return (
    <div className="flex flex-col h-[calc(100vh-48px)]">
      {/* Header */}
      <div className="surface-card rounded-2xl px-5 py-3.5 flex items-center justify-between shrink-0 mb-3">
        <div className="flex items-center gap-3.5">
          <Link
            href="/sessions"
            className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:border-slate-300 transition-all"
          >
            <ArrowLeft size={15} />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{scenarioName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded font-semibold capitalize ${difficultyClass}`}
              >
                {session.scenario?.difficulty}
              </span>
              <span className="text-[10px] text-slate-500">
                {session.mode === "voice" ? "🎙 Voice" : "💬 Text"}
              </span>
            </div>
          </div>
        </div>

        {session.status === "active" && (
          <Link
            href={`/sessions/${sessionId}/voice`}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-slate-100 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-200 font-medium transition-all"
          >
            <Mic size={12} />
            Switch to voice
          </Link>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden surface-card rounded-2xl">
        {session.status === "active" ? (
          <ChatInterface
            sessionId={sessionId}
            scenarioId={session.scenarioId}
            onComplete={handleComplete}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-5">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                session.status === "completed"
                  ? "bg-green-50"
                  : "bg-gray-100"
              }`}
            >
              {session.status === "completed" ? (
                <CheckCircle2 size={28} className="text-green-500" />
              ) : (
                <XCircle size={28} className="text-gray-400" />
              )}
            </div>
            <div className="text-center">
              <p className="font-semibold text-gray-800 capitalize">
                Session {session.status}
              </p>
              {session.status === "completed" && (
                <p className="text-sm text-gray-400 mt-1">
                  View your detailed performance report
                </p>
              )}
            </div>
            {session.status === "completed" && (
              <Link
                href={`/feedback/${sessionId}`}
                className="px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors shadow-brand-sm"
              >
                View Feedback →
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
