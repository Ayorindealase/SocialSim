"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useConvexUser } from "@/lib/useConvexUser";
import Link from "next/link";
import { MessageSquare, Mic, Plus, History, Video } from "lucide-react";

function getScoreColor(score: number) {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-500";
  return "text-rose-500";
}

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

export default function SessionsPage() {
  const { convexUser, loading } = useConvexUser();
  const sessions = useQuery(
    api.sessions.list,
    convexUser ? { userId: convexUser._id } : "skip"
  );

  if (loading || !convexUser) {
    return (
      <div className="max-w-5xl mx-auto space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[84px] rounded-2xl surface-card animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="surface-card rounded-3xl px-7 py-6 mb-5 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <History size={16} className="text-slate-500" />
            <span className="eyebrow">Session History</span>
          </div>
          <h1 className="title-display text-3xl font-semibold">Sessions</h1>
        </div>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          <Plus size={14} />
          New session
        </Link>
      </div>

      {!sessions || sessions.length === 0 ? (
        <div className="surface-card rounded-3xl text-center py-20">
          <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageSquare size={24} className="text-brand-500" />
          </div>
          <p className="font-semibold text-slate-800 text-base mb-1">No sessions yet</p>
          <p className="text-sm text-slate-500 mb-6 max-w-sm mx-auto">
            Start your first practice session to begin building confidence.
          </p>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold hover:bg-brand-700 transition-colors"
          >
            <Plus size={14} />
            Get started
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((session: (typeof sessions)[number]) => {
            const scenarioType = session.scenario?.type ?? "";
            const scenarioName = scenarioType
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c: string) => c.toUpperCase());
            const icon = SCENARIO_ICONS[scenarioType] ?? "🎭";
            const ModeIcon =
              session.mode === "voice" ? Mic : session.mode === "video" ? Video : MessageSquare;

            const href = session.feedback
              ? `/feedback/${session._id}`
              : session.status === "active"
                ? session.mode === "voice"
                  ? `/sessions/${session._id}/voice`
                  : session.mode === "video"
                    ? `/sessions/${session._id}/video`
                    : `/sessions/${session._id}`
                : `/sessions/${session._id}`;

            return (
              <Link
                key={session._id}
                href={href}
                className="surface-card rounded-2xl px-4 py-4 flex items-center justify-between hover:border-brand-200 hover:bg-white transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-lg shrink-0">
                    {icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{scenarioName}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                        <ModeIcon size={11} />
                        {session.mode}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 capitalize">
                      {session.scenario?.difficulty} ·{" "}
                      {new Date(session.startedAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {session.feedback && (
                    <div className="text-right">
                      <div className={`text-sm font-bold ${getScoreColor(session.feedback.overallScore)}`}>
                        {session.feedback.overallScore}
                      </div>
                      <div className="text-[10px] text-slate-500">/100</div>
                    </div>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                      session.status === "completed"
                        ? "bg-emerald-50 text-emerald-700"
                        : session.status === "active"
                          ? "bg-brand-50 text-brand-700"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {session.status}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
