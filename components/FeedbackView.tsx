"use client";

import { Doc } from "@/convex/_generated/dataModel";
import { useEffect, useState } from "react";
import { CheckCircle2, TrendingUp, Lightbulb, Film } from "lucide-react";

interface FeedbackViewProps {
  feedback: Doc<"feedback">;
  scenarioType: string;
  difficulty: string;
}

function getScoreColor(score: number) {
  if (score >= 80) return { stroke: "#22c55e", track: "#dcfce7", text: "text-green-600", label: "Excellent" };
  if (score >= 60) return { stroke: "#f59e0b", track: "#fef3c7", text: "text-amber-500", label: "Good" };
  return { stroke: "#ef4444", track: "#fee2e2", text: "text-red-500", label: "Needs work" };
}

interface ScoreRingProps {
  score: number;
  label: string;
  size?: "lg" | "md" | "sm";
}

function ScoreRing({ score, label, size = "md" }: ScoreRingProps) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 120);
    return () => clearTimeout(t);
  }, []);

  const radius = size === "lg" ? 46 : size === "md" ? 32 : 24;
  const strokeWidth = size === "lg" ? 7 : size === "md" ? 5.5 : 4.5;
  const dim = (radius + strokeWidth) * 2 + 4;
  const circumference = 2 * Math.PI * radius;
  const offset = animated
    ? circumference * (1 - score / 100)
    : circumference;

  const { stroke, track, text } = getScoreColor(score);

  const textSize =
    size === "lg" ? "text-2xl" : size === "md" ? "text-base" : "text-sm";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg
          width={dim}
          height={dim}
          viewBox={`0 0 ${dim} ${dim}`}
          className="-rotate-90"
        >
          {/* Track */}
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke={track}
            strokeWidth={strokeWidth}
          />
          {/* Progress */}
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: "stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        </svg>
        {/* Score number */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-extrabold ${textSize} ${text} leading-none`}>
            {score}
          </span>
        </div>
      </div>
      <span className="text-xs text-gray-500 font-medium text-center">
        {label}
      </span>
    </div>
  );
}

export function FeedbackView({
  feedback,
  scenarioType,
  difficulty,
}: FeedbackViewProps) {
  const overallColor = getScoreColor(feedback.overallScore);

  return (
    <div className="space-y-5">
      {/* Score hero card */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-5">
          Performance Scores
        </p>
        <div className="flex items-center justify-around">
          <ScoreRing
            score={feedback.overallScore}
            label="Overall"
            size="lg"
          />
          <div className="w-px h-20 bg-gray-100" />
          <ScoreRing
            score={feedback.socialCuesScore}
            label="Social Cues"
            size="md"
          />
          <ScoreRing
            score={feedback.verbalScore}
            label="Verbal"
            size="md"
          />
          <ScoreRing
            score={feedback.emotionalScore}
            label="Emotional"
            size="md"
          />
        </div>

        {/* Overall label badge */}
        <div className="mt-5 pt-4 border-t border-gray-50 text-center">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
              feedback.overallScore >= 80
                ? "bg-green-50 text-green-700"
                : feedback.overallScore >= 60
                  ? "bg-amber-50 text-amber-700"
                  : "bg-red-50 text-red-700"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                feedback.overallScore >= 80
                  ? "bg-green-500"
                  : feedback.overallScore >= 60
                    ? "bg-amber-500"
                    : "bg-red-500"
              }`}
            />
            {overallColor.label}
          </span>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp size={15} className="text-brand-600" />
          <h2 className="text-sm font-semibold text-gray-900">Summary</h2>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed">
          {feedback.summary}
        </p>
      </div>

      {/* Strengths */}
      {feedback.strengths.length > 0 && (
        <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 size={15} className="text-green-600" />
            <h2 className="text-sm font-semibold text-green-900">
              Strengths
            </h2>
          </div>
          <ul className="space-y-2.5">
            {feedback.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span className="text-sm text-green-800 leading-relaxed">
                  {s}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Areas for growth */}
      {feedback.improvements.length > 0 && (
        <div className="bg-amber-50 rounded-2xl p-6 border border-amber-100">
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb size={15} className="text-amber-600" />
            <h2 className="text-sm font-semibold text-amber-900">
              Areas for Growth
            </h2>
          </div>
          <div className="space-y-3">
            {feedback.improvements.map((imp, i) => (
              <div
                key={i}
                className="bg-white rounded-xl p-4 border border-amber-100 shadow-sm"
              >
                <div className="text-sm font-semibold text-amber-900 mb-1.5">
                  {imp.area}
                </div>
                <p className="text-sm text-gray-600 mb-2 leading-relaxed">
                  {imp.suggestion}
                </p>
                {imp.example && (
                  <div className="bg-amber-50 rounded-lg px-3 py-2 border-l-2 border-amber-300">
                    <p className="text-xs text-amber-800 italic leading-relaxed">
                      &ldquo;{imp.example}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key moments — Social Replay */}
      {feedback.keyMoments.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Film size={15} className="text-brand-600" />
            <h2 className="text-sm font-semibold text-gray-900">
              Social Replay
            </h2>
            <span className="ml-auto text-xs text-gray-400 font-medium">
              Key moments
            </span>
          </div>
          <div className="space-y-3">
            {feedback.keyMoments.map((km, i) => (
              <div
                key={i}
                className={`rounded-xl p-4 border ${
                  km.type === "positive"
                    ? "bg-green-50 border-green-100"
                    : "bg-blue-50 border-blue-100"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      km.type === "positive"
                        ? "bg-green-200 text-green-700"
                        : "bg-blue-200 text-blue-700"
                    }`}
                  >
                    <span className="text-[10px] font-bold">
                      {km.type === "positive" ? "★" : "i"}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900 mb-1">
                      {km.moment}
                    </div>
                    <div className="text-xs text-gray-500 leading-relaxed">
                      {km.explanation}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
