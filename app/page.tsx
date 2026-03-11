import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import {
  Brain,
  Zap,
  BarChart3,
  Shield,
  ArrowRight,
  CheckCircle,
  Mic,
  MessageSquare,
} from "lucide-react";

const SCENARIOS = [
  { icon: "💼", label: "Job Interviews" },
  { icon: "🎉", label: "Social Gatherings" },
  { icon: "🤝", label: "Conflict Resolution" },
  { icon: "❤️", label: "First Dates" },
  { icon: "🏢", label: "Workplace Talks" },
  { icon: "👨‍👩‍👧", label: "Family Situations" },
  { icon: "🏥", label: "Medical Visits" },
  { icon: "🛍️", label: "Retail Interactions" },
];

const FEATURES = [
  {
    icon: Brain,
    title: "Realistic AI Partners",
    desc: "GPT-4o-powered characters respond naturally and adapt to your style — just like real people.",
  },
  {
    icon: BarChart3,
    title: "Detailed Score Reports",
    desc: "Get scored on Social Cues, Verbal Skill, and Emotional Intelligence with actionable coaching tips.",
  },
  {
    icon: Shield,
    title: "Safe Space to Fail",
    desc: "Make mistakes without real consequences. Every session is a private, judgment-free practice ground.",
  },
];

const TRUST_ITEMS = [
  "No credit card required",
  "Free to start",
  "Text & voice modes",
];

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky nav */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 h-[60px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shadow-brand-sm group-hover:bg-brand-700 transition-colors">
              <Brain size={14} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 tracking-tight text-sm">
              SocialSim
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/sign-in"
              className="text-sm text-gray-500 hover:text-gray-900 font-medium px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-all"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="text-sm px-4 py-2 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 transition-colors shadow-brand-sm"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white dot-grid">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-50/60 via-transparent to-purple-50/40 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto px-6 pt-20 pb-24 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 border border-brand-200 rounded-full text-brand-700 text-xs font-semibold mb-8 tracking-wide">
            <Zap size={11} className="text-brand-500" />
            AI-Powered Social Skills Training
          </div>

          {/* Headline */}
          <h1 className="text-[3.75rem] leading-[1.1] font-extrabold text-gray-900 tracking-tight mb-6">
            Practice real conversations
            <br />
            <span className="text-gradient">without the pressure.</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            SocialSim is your AI flight simulator for social situations.
            Practice job interviews, first dates, difficult conversations,
            and more — privately, at your own pace.
          </p>

          {/* CTAs */}
          <div className="flex items-center justify-center gap-4 mb-10">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-brand-600 text-white rounded-xl font-semibold hover:bg-brand-700 transition-all shadow-brand-md hover:shadow-brand-lg hover:-translate-y-0.5 text-sm"
            >
              Start practicing free
              <ArrowRight size={15} />
            </Link>
            <Link
              href="/sign-in"
              className="px-7 py-3.5 text-gray-600 font-semibold hover:text-gray-900 transition-colors text-sm"
            >
              Sign in →
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="flex items-center justify-center gap-6 flex-wrap">
            {TRUST_ITEMS.map((t) => (
              <div
                key={t}
                className="flex items-center gap-1.5 text-sm text-gray-400"
              >
                <CheckCircle size={13} className="text-green-500 shrink-0" />
                {t}
              </div>
            ))}
          </div>
        </div>

        {/* Floating mode cards */}
        <div className="relative max-w-2xl mx-auto px-6 pb-16 flex justify-center gap-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-3 flex-1 max-w-[200px]">
            <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center shrink-0">
              <MessageSquare size={16} className="text-brand-600" />
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-900">
                Text Mode
              </div>
              <div className="text-xs text-gray-400">Chat-based practice</div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-3 flex-1 max-w-[200px]">
            <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center shrink-0">
              <Mic size={16} className="text-red-500" />
            </div>
            <div>
              <div className="text-xs font-semibold text-gray-900">
                Voice Mode
              </div>
              <div className="text-xs text-gray-400">Speak out loud</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-24">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-gray-900 tracking-tight mb-3">
            Everything you need to improve
          </h2>
          <p className="text-gray-400 max-w-lg mx-auto">
            Built for people who want to get better at the human side of life.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group p-6 rounded-2xl border border-gray-100 hover:border-brand-200 hover:shadow-md transition-all duration-200 bg-white"
            >
              <div className="w-11 h-11 rounded-xl bg-brand-50 flex items-center justify-center mb-5 group-hover:bg-brand-100 transition-colors">
                <Icon size={20} className="text-brand-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2 text-sm">
                {title}
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Scenarios grid */}
      <section className="bg-gray-50 py-24">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 tracking-tight mb-3">
              8 real-life scenarios
            </h2>
            <p className="text-gray-400">
              From job interviews to medical visits — every situation you need to master.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {SCENARIOS.map((s) => (
              <div
                key={s.label}
                className="bg-white rounded-2xl p-5 border border-gray-100 text-center hover:border-brand-200 hover:shadow-sm transition-all group cursor-default"
              >
                <div className="text-3xl mb-3">{s.icon}</div>
                <div className="text-xs font-semibold text-gray-600 group-hover:text-brand-700 transition-colors">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-28">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-gray-900 tracking-tight mb-4">
            Ready to level up your
            <br />
            social confidence?
          </h2>
          <p className="text-lg text-gray-400 mb-10 leading-relaxed">
            Join people using SocialSim to build real confidence through
            practice and instant AI feedback.
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2.5 px-8 py-4 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 transition-all shadow-brand-md hover:shadow-brand-lg hover:-translate-y-0.5 text-base"
          >
            Get started for free
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center">
              <Brain size={12} className="text-white" />
            </div>
            <span className="text-sm font-semibold text-gray-600">
              SocialSim
            </span>
          </div>
          <p className="text-xs text-gray-400">
            AI-powered social skills training
          </p>
        </div>
      </footer>
    </div>
  );
}
