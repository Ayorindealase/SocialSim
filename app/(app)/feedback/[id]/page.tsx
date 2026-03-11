"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { FeedbackView } from "@/components/FeedbackView";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Loader2, Brain } from "lucide-react";
import { use } from "react";

const SCENARIO_ICONS: Record<string, string> = {
  job_interview: "💼",
  social_gathering: "🎉",
  conflict_resolution: "🤝",
  dating: "❤️",
  workplace: "🏢",
  family: "👨‍👩‍👧",
  medical: "🏥",
  retail: "🛍️",
};

export default function FeedbackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const sessionId = id as Id<"sessions">;
  const session = useQuery(api.sessions.getById, { id: sessionId });
  const feedback = useQuery(api.feedback.get, { sessionId });

  if (!session || feedback === undefined) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <Loader2 size={20} className="text-gray-300 animate-spin" />
      </div>
    );
  }

  if (feedback === null) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-8 text-center">
        <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mb-4">
          <Brain size={28} className="text-brand-400" />
        </div>
        <p className="font-semibold text-gray-800 mb-1">
          Feedback not yet available
        </p>
        <p className="text-sm text-gray-400 mb-6 max-w-[200px]">
          Complete the session to generate your performance report.
        </p>
        <Link
          href={`/sessions/${sessionId}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors shadow-brand-sm"
        >
          Go to Session →
        </Link>
      </div>
    );
  }

  const scenarioType = session.scenario?.type ?? "";
  const scenarioName = scenarioType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());
  const icon = SCENARIO_ICONS[scenarioType] ?? "🎭";
  const overallScore = feedback.overallScore;
  const scoreLabel =
    overallScore >= 80 ? "Excellent" : overallScore >= 60 ? "Good" : "Needs work";
  const scoreBg =
    overallScore >= 80
      ? "bg-green-600"
      : overallScore >= 60
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="min-h-full">
      {/* Page header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="max-w-3xl flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <Link
              href="/sessions"
              className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-all"
            >
              <ArrowLeft size={15} />
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="text-xl">{icon}</span>
              <div>
                <h1 className="text-sm font-bold text-gray-900">
                  {scenarioName}
                </h1>
                <p className="text-xs text-gray-400 capitalize mt-0.5">
                  {session.scenario?.difficulty} · Feedback report
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick score badge */}
            <div
              className={`${scoreBg} text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm`}
            >
              {overallScore} / 100 · {scoreLabel}
            </div>
            <Link
              href="/scenarios"
              className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all"
            >
              <RefreshCw size={12} />
              Practice again
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-8 max-w-3xl">
        <FeedbackView
          feedback={feedback}
          scenarioType={scenarioType}
          difficulty={session.scenario?.difficulty ?? ""}
        />
      </div>
    </div>
  );
}
