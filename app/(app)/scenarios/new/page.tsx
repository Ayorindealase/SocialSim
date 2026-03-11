"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useConvexUser } from "@/lib/useConvexUser";
import { useState, Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, MessageSquare, Mic, Video, Loader2 } from "lucide-react";

const SCENARIO_LABELS: Record<string, string> = {
  job_interview: "Job Interview",
  social_gathering: "Social Gathering",
  conflict_resolution: "Conflict Resolution",
  dating: "First Date",
  workplace: "Workplace",
  family: "Family Gathering",
  medical: "Medical Visit",
  retail: "Retail Interaction",
};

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

const DIFFICULTY_CONFIG = {
  beginner: {
    label: "Beginner",
    desc: "Gentle, supportive conversation",
    color: "text-green-700",
    activeBg: "bg-green-600",
  },
  intermediate: {
    label: "Intermediate",
    desc: "Realistic, slightly challenging",
    color: "text-amber-700",
    activeBg: "bg-amber-500",
  },
  advanced: {
    label: "Advanced",
    desc: "Tough, high-pressure practice",
    color: "text-red-700",
    activeBg: "bg-red-500",
  },
} as const;

function NewScenarioForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const type = searchParams.get("type") ?? "job_interview";
  const { convexUser } = useConvexUser();

  const createScenario = useMutation(api.scenarios.create);
  const createSession = useMutation(api.sessions.create);

  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("beginner");
  const [context, setContext] = useState("");
  const [mode, setMode] = useState<"text" | "voice" | "video">("text");
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (!convexUser) return;
    setLoading(true);
    try {
      const scenarioId = await createScenario({
        userId: convexUser._id,
        type,
        difficulty,
        context: context.trim() || undefined,
      });
      const sessionId = await createSession({
        userId: convexUser._id,
        scenarioId,
        mode,
      });
      const path =
        mode === "video" && type === "family"
          ? `/sessions/${sessionId}/family-gathering`
          : mode === "video"
            ? `/sessions/${sessionId}/video`
            : mode === "voice"
              ? `/sessions/${sessionId}/voice`
              : `/sessions/${sessionId}`;
      router.push(path);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const icon = SCENARIO_ICONS[type] ?? "🎭";
  const label = SCENARIO_LABELS[type] ?? type;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back */}
      <Link
        href="/scenarios"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 font-medium mb-6 transition-colors"
      >
        <ArrowLeft size={14} />
        All scenarios
      </Link>

      {/* Scenario header */}
      <div className="surface-card rounded-3xl px-6 py-5 flex items-center gap-3.5 mb-5">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-2xl shrink-0 shadow-brand-sm">
          {icon}
        </div>
        <div>
          <h1 className="title-display text-2xl font-semibold">{label}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Customize your practice session
          </p>
        </div>
      </div>

      <div className="space-y-6 surface-card rounded-3xl p-6">
        {/* Difficulty */}
        <div>
          <label className="block eyebrow mb-3">
            Difficulty
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              ["beginner", "intermediate", "advanced"] as const
            ).map((d) => {
              const cfg = DIFFICULTY_CONFIG[d];
              const isActive = difficulty === d;
              return (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`py-2.5 px-3 rounded-xl text-sm font-semibold transition-all duration-150 border ${
                    isActive
                      ? `${cfg.activeBg} text-white border-transparent shadow-sm`
                      : "bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-200/70"
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 mt-2 pl-0.5">
            {DIFFICULTY_CONFIG[difficulty].desc}
          </p>
        </div>

        {/* Mode */}
        <div>
          <label className="block eyebrow mb-3">
            Session Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "text", label: "Text", icon: MessageSquare, sub: "Chat" },
                { id: "voice", label: "Voice", icon: Mic, sub: "Realtime" },
                { id: "video", label: "Video", icon: Video, sub: "AI Person" },
              ] as const
            ).map(({ id: m, label, icon: Icon, sub }) => {
              const isActive = mode === m;
              return (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`py-3 px-2 rounded-xl text-sm font-semibold flex flex-col items-center justify-center gap-1 transition-all duration-150 border ${
                    isActive
                      ? "bg-brand-600 text-white border-transparent shadow-sm"
                      : "bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-200/70"
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                  <span
                    className={`text-[10px] font-normal ${isActive ? "text-white/70" : "text-gray-400"}`}
                  >
                    {sub}
                  </span>
                </button>
              );
            })}
          </div>
          {mode === "video" && (
            <p className="text-xs text-brand-700 mt-2 pl-0.5 font-medium">
              {type === "family"
                ? "✦ Navigate a room with 5 family members — each with their own personality"
                : "✦ Talk face-to-face with a realistic AI person"}
            </p>
          )}
        </div>

        {/* Context */}
        <div>
          <label className="block eyebrow mb-2">
            Additional context{" "}
            <span className="text-slate-400 normal-case font-normal">
              (optional)
            </span>
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder={
              type === "job_interview"
                ? "e.g. 'for a senior software engineering role at a startup'"
                : "Add any specific context to personalise this scenario…"
            }
            className="w-full rounded-xl border border-slate-200 bg-white/70 p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent transition-all text-slate-700 placeholder:text-slate-400"
            rows={3}
          />
        </div>

        {/* Submit */}
        <button
          onClick={handleStart}
          disabled={loading || !convexUser}
          className="w-full bg-slate-900 text-white rounded-xl py-3.5 font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 text-sm"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Setting up your session…
            </>
          ) : (
            "Start Session →"
          )}
        </button>
      </div>
    </div>
  );
}

export default function NewScenarioPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-6" />
          <div className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
        </div>
      }
    >
      <NewScenarioForm />
    </Suspense>
  );
}
