"use client";

import { useRouter } from "next/navigation";
import { ScenarioCard } from "@/components/ScenarioCard";
import { Layers } from "lucide-react";

const SCENARIO_TYPES = [
  {
    type: "job_interview",
    icon: "💼",
    title: "Job Interview",
    description:
      "Practice answering interview questions with a realistic hiring manager.",
  },
  {
    type: "social_gathering",
    icon: "🎉",
    title: "Social Gathering",
    description: "Work on small talk and mingling at parties or meetups.",
  },
  {
    type: "conflict_resolution",
    icon: "🤝",
    title: "Conflict Resolution",
    description:
      "Practice assertive, respectful communication during disagreements.",
  },
  {
    type: "dating",
    icon: "❤️",
    title: "First Date",
    description: "Practice natural conversation on a first date at a café.",
  },
  {
    type: "workplace",
    icon: "🏢",
    title: "Workplace",
    description:
      "Navigate team meetings, feedback sessions, and collaboration.",
  },
  {
    type: "family",
    icon: "👨‍👩‍👧",
    title: "Family Gathering",
    description:
      "Practice navigating family dynamics and expectations gracefully.",
  },
  {
    type: "medical",
    icon: "🏥",
    title: "Medical Visit",
    description:
      "Communicate symptoms clearly and ask questions during appointments.",
  },
  {
    type: "retail",
    icon: "🛍️",
    title: "Retail Interaction",
    description:
      "Practice complaints, returns, or asking for help in stores.",
  },
];

export default function ScenariosPage() {
  const router = useRouter();

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="surface-card rounded-3xl px-7 py-6 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Layers size={18} className="text-slate-500" />
          <span className="eyebrow">
            Scenarios
          </span>
        </div>
        <h1 className="title-display text-3xl font-semibold">
          Choose a scenario
        </h1>
        <p className="text-slate-500 mt-1 text-sm">
          Select a social situation to practice
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {SCENARIO_TYPES.map((scenario) => (
          <ScenarioCard
            key={scenario.type}
            {...scenario}
            onClick={() =>
              router.push(`/scenarios/new?type=${scenario.type}`)
            }
          />
        ))}
      </div>
    </div>
  );
}
