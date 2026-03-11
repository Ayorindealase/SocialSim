"use client";

const SCENARIO_THEMES: Record<
  string,
  { from: string; to: string; ring: string }
> = {
  job_interview: {
    from: "from-blue-500",
    to: "to-indigo-600",
    ring: "ring-blue-100",
  },
  social_gathering: {
    from: "from-purple-500",
    to: "to-fuchsia-600",
    ring: "ring-purple-100",
  },
  conflict_resolution: {
    from: "from-orange-400",
    to: "to-red-500",
    ring: "ring-orange-100",
  },
  dating: {
    from: "from-rose-400",
    to: "to-pink-600",
    ring: "ring-rose-100",
  },
  workplace: {
    from: "from-teal-500",
    to: "to-cyan-600",
    ring: "ring-teal-100",
  },
  family: {
    from: "from-green-500",
    to: "to-emerald-600",
    ring: "ring-green-100",
  },
  medical: {
    from: "from-sky-400",
    to: "to-blue-600",
    ring: "ring-sky-100",
  },
  retail: {
    from: "from-violet-500",
    to: "to-purple-700",
    ring: "ring-violet-100",
  },
};

interface ScenarioCardProps {
  type: string;
  icon: string;
  title: string;
  description: string;
  onClick: () => void;
}

export function ScenarioCard({
  type,
  icon,
  title,
  description,
  onClick,
}: ScenarioCardProps) {
  const theme = SCENARIO_THEMES[type] ?? {
    from: "from-brand-500",
    to: "to-brand-700",
    ring: "ring-brand-100",
  };

  return (
    <button
      onClick={onClick}
      className="group surface-card rounded-3xl p-5 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(15,23,42,0.45)] transition-all duration-200 text-left w-full"
    >
      {/* Icon badge */}
      <div
        className={`w-13 h-13 rounded-2xl bg-gradient-to-br ${theme.from} ${theme.to} flex items-center justify-center text-2xl mb-4 shadow-sm ring-4 ${theme.ring} group-hover:scale-105 transition-transform duration-200`}
      >
        {icon}
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-700 transition-colors mb-1.5">
        {title}
      </h3>

      {/* Description */}
      <p className="text-sm text-slate-500 leading-relaxed line-clamp-2">
        {description}
      </p>
    </button>
  );
}
