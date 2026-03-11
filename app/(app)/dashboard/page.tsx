"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useConvexUser } from "@/lib/useConvexUser";
import Link from "next/link";
import {
  MessageSquare,
  CheckCircle2,
  Star,
  ArrowRight,
  Plus,
  Mic,
  Video,
  TrendingUp,
} from "lucide-react";

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

function getScoreColor(score: number) {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-500";
  return "text-rose-500";
}

export default function DashboardPage() {
  const { convexUser, loading } = useConvexUser();
  const stats = useQuery(
    api.users.getStats,
    convexUser ? { userId: convexUser._id } : "skip"
  );
  const sessions = useQuery(
    api.sessions.list,
    convexUser ? { userId: convexUser._id } : "skip"
  );

  if (loading || !convexUser) return <DashboardSkeleton />;

  const firstName = convexUser.name.split(" ")[0];
  const recentSessions = sessions?.slice(0, 5) ?? [];
  const avg = stats?.avgScore ?? 0;

  return (
    <div className="max-w-6xl mx-auto">
      <section className="surface-card rounded-3xl px-7 py-7 mb-6 relative overflow-hidden">
        <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute -left-20 -bottom-20 w-64 h-64 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="relative">
          <p className="eyebrow mb-1 capitalize">Good {getTimeOfDay()}</p>
          <h1 className="title-display text-3xl font-semibold mb-2">{firstName}, welcome back</h1>
          <p className="text-slate-500 text-sm max-w-2xl">
            Build social confidence with realistic practice sessions and precise feedback.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="surface-card rounded-2xl p-5">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center mb-3">
            <MessageSquare size={18} className="text-brand-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.totalSessions ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Total Sessions</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.completedSessions ?? 0}</p>
          <p className="text-xs text-slate-500 mt-1">Completed</p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center mb-3">
            <Star size={18} className="text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{avg ? avg : "—"}</p>
          <p className="text-xs text-slate-500 mt-1">Average Score</p>
        </div>
        <Link
          href="/scenarios"
          className="rounded-2xl p-5 bg-slate-900 text-white border border-slate-900 hover:bg-slate-800 transition-colors flex flex-col justify-between"
        >
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-3">
            <Plus size={18} />
          </div>
          <div>
            <p className="font-semibold text-sm">Start New Session</p>
            <p className="text-xs text-slate-300 mt-1">Text, voice, or video practice</p>
          </div>
        </Link>
      </section>

      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <TrendingUp size={16} className="text-slate-500" />
            Recent Sessions
          </h2>
          <Link href="/sessions" className="text-sm text-brand-600 font-medium hover:text-brand-700">
            View all
          </Link>
        </div>

        {recentSessions.length === 0 ? (
          <div className="surface-soft rounded-2xl p-10 text-center">
            <p className="text-sm font-medium text-slate-700 mb-1">No sessions yet</p>
            <p className="text-sm text-slate-500 mb-4">Start your first practice to see progress here.</p>
            <Link
              href="/scenarios"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 text-white px-4 py-2 text-sm font-semibold hover:bg-brand-700"
            >
              Start now
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentSessions.map((session: (typeof recentSessions)[number]) => {
              const scenarioName = session.scenario?.type
                .replace(/_/g, " ")
                .replace(/\b\w/g, (c: string) => c.toUpperCase());
              const modeIcon =
                session.mode === "voice" ? Mic : session.mode === "video" ? Video : MessageSquare;
              const ModeIcon = modeIcon;
              const href = session.feedback ? `/feedback/${session._id}` : `/sessions/${session._id}`;

              return (
                <Link
                  key={session._id}
                  href={href}
                  className="surface-soft rounded-2xl px-4 py-3.5 flex items-center justify-between hover:border-brand-200 hover:bg-white transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                      <ModeIcon size={15} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{scenarioName}</p>
                      <p className="text-xs text-slate-500 capitalize">
                        {session.scenario?.difficulty} · {session.mode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {session.feedback && (
                      <p className={`text-sm font-bold ${getScoreColor(session.feedback.overallScore)}`}>
                        {session.feedback.overallScore}
                      </p>
                    )}
                    <span className="text-[11px] px-2 py-1 rounded-full bg-slate-100 text-slate-600 font-medium capitalize">
                      {session.status}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="h-36 rounded-3xl surface-card animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-36 rounded-2xl surface-card animate-pulse" />
        ))}
      </div>
      <div className="h-72 rounded-3xl surface-card animate-pulse" />
    </div>
  );
}
