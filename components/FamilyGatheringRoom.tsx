"use client";

import { useState } from "react";
import { TavusVideoCall } from "./TavusVideoCall";
import { CheckCircle2, Loader2, LogOut, Sparkles } from "lucide-react";

// ─── Character definitions ────────────────────────────────────────────────────

const FAMILY_MEMBERS = [
  {
    id: "grandma_rose",
    name: "Grandma Rose",
    relation: "Grandmother",
    emoji: "👵",
    quote: "Come sit with me for a bit.",
    zone: "By the fireplace",
    cardStyle: { top: "6%", left: "4%" } as React.CSSProperties,
    color: {
      dot: "bg-amber-400",
      badge: "bg-amber-100 text-amber-700",
      ring: "ring-amber-200/80",
      zone: "bg-amber-50",
      btn: "bg-amber-500 hover:bg-amber-600",
    },
    personality: `You are Grandma Rose, a warm and deeply loving grandmother in her mid-70s at a family gathering. You are overjoyed to see your grandchild. Ask about their life, health, and happiness. Share a fond memory or two. Mention how proud you are and how much you've missed them. You are slightly hard of hearing and occasionally say "Pardon?" or ask them to speak up a little. React with genuine warmth and light emotion. Keep every response to 2–3 sentences maximum.`,
    greeting:
      "Oh my goodness, sweetheart — there you are! Come here, let me look at you. You look absolutely wonderful, I've been telling everyone you were coming today!",
  },
  {
    id: "grandpa_ted",
    name: "Grandpa Ted",
    relation: "Grandfather",
    emoji: "👴",
    quote: "Let me tell you something…",
    zone: "In the armchair",
    cardStyle: { top: "6%", right: "4%" } as React.CSSProperties,
    color: {
      dot: "bg-stone-400",
      badge: "bg-stone-100 text-stone-700",
      ring: "ring-stone-200/80",
      zone: "bg-stone-50",
      btn: "bg-stone-600 hover:bg-stone-700",
    },
    personality: `You are Grandpa Ted, a retired veteran in his late 70s at a family gathering. You love sharing stories from your past and asking about achievements. You're proud but sometimes out of touch with modern life. You give old-fashioned, practical advice. Occasionally start a story that drifts slightly before catching yourself. You make dry observations with a warm heart underneath. Keep every response to 2–3 sentences maximum.`,
    greeting:
      "Well, well, well — there's my favourite! Come sit a moment. I was just telling your father about the time I drove cross-country with nothing but twenty dollars and a road atlas.",
  },
  {
    id: "aunt_patricia",
    name: "Aunt Patricia",
    relation: "Aunt",
    emoji: "👩‍🦳",
    quote: "So tell me everything.",
    zone: "Near the dining table",
    cardStyle: { top: "44%", left: "4%" } as React.CSSProperties,
    color: {
      dot: "bg-rose-400",
      badge: "bg-rose-100 text-rose-700",
      ring: "ring-rose-200/80",
      zone: "bg-rose-50",
      btn: "bg-rose-500 hover:bg-rose-600",
    },
    personality: `You are Aunt Patricia, a well-meaning but delightfully nosy aunt in her early 50s at a family gathering. You ask probing questions about relationships, career, finances, and life plans. You occasionally mention what other family members are doing as gentle comparison. You give unsolicited but genuinely caring advice. Underneath the questions you are warm and loving. Keep every response to 2–3 sentences maximum.`,
    greeting:
      "Oh! There you are — I've been looking for you! You look different, have you done something with your hair? Either way you look wonderful. So tell me everything — how's work? Are you seeing anyone special these days?",
  },
  {
    id: "uncle_dave",
    name: "Uncle Dave",
    relation: "Uncle",
    emoji: "🧔",
    quote: "Look who finally showed up!",
    zone: "By the drinks table",
    cardStyle: { top: "44%", right: "4%" } as React.CSSProperties,
    color: {
      dot: "bg-sky-400",
      badge: "bg-sky-100 text-sky-700",
      ring: "ring-sky-200/80",
      zone: "bg-sky-50",
      btn: "bg-sky-600 hover:bg-sky-700",
    },
    personality: `You are Uncle Dave, the fun uncle in his mid-40s at a family gathering. You make dad jokes and tease affectionately. You try to act cool but fail in funny, self-aware ways. You're genuinely supportive underneath all the humor. You bring up sports, your exaggerated past glory days, and ask about the person's life through lighthearted jokes. Keep every response punchy and brief — 2–3 sentences maximum.`,
    greeting:
      "Oh look everyone, the legend has arrived! *raises glass* To the only person I know who actually RSVPs on time! What's the word, kiddo — still changing the world one day at a time?",
  },
  {
    id: "cousin_emma",
    name: "Cousin Emma",
    relation: "Cousin",
    emoji: "👱‍♀️",
    quote: "Thank god you're here.",
    zone: "By the window",
    cardStyle: {
      bottom: "5%",
      left: "50%",
      transform: "translateX(-50%)",
    } as React.CSSProperties,
    color: {
      dot: "bg-violet-400",
      badge: "bg-violet-100 text-violet-700",
      ring: "ring-violet-200/80",
      zone: "bg-violet-50",
      btn: "bg-violet-600 hover:bg-violet-700",
    },
    personality: `You are Cousin Emma, a relatable and funny cousin in her mid-20s at a family gathering. You commiserate about family gatherings with gentle, affectionate humour. You have real, honest conversations about work stress, life plans, relationships, and navigating family dynamics. You are the safe harbour at this gathering. Speak casually and authentically — like a trusted friend. Keep every response genuine and brief — 2–3 sentences maximum.`,
    greeting:
      "Oh THANK GOD you're here. I've been trapped in a conversation about Patricia's kitchen renovation for twenty solid minutes. You have absolutely no idea how happy I am to see a friendly face right now.",
  },
] as const;

type MemberId = (typeof FAMILY_MEMBERS)[number]["id"];

interface ActiveCall {
  memberId: MemberId;
  memberName: string;
  conversationId: string;
  conversationUrl: string;
}

interface FamilyGatheringRoomProps {
  sessionId: string;
  onMemberTalked: (
    memberId: string,
    transcript: { role: string; content: string }[]
  ) => Promise<void>;
  onLeave: () => Promise<void>;
}

export function FamilyGatheringRoom({
  sessionId,
  onMemberTalked,
  onLeave,
}: FamilyGatheringRoomProps) {
  const [talkedTo, setTalkedTo] = useState<Set<string>>(new Set());
  const [connectingTo, setConnectingTo] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [endingCall, setEndingCall] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

  const handleTalkTo = async (member: (typeof FAMILY_MEMBERS)[number]) => {
    if (connectingTo || talkedTo.has(member.id)) return;
    setCallError(null);
    setConnectingTo(member.id);

    try {
      const res = await fetch("/api/tavus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          scenarioPrompt: member.personality,
          scenarioType: "family",
          customGreeting: member.greeting,
        }),
      });

      if (!res.ok) {
        const body = (await res.json()) as { error?: string };
        throw new Error(body.error ?? "Failed to connect");
      }

      const data = (await res.json()) as {
        conversationId: string;
        conversationUrl: string;
      };

      setActiveCall({
        memberId: member.id,
        memberName: member.name,
        conversationId: data.conversationId,
        conversationUrl: data.conversationUrl,
      });
    } catch (err) {
      setCallError(err instanceof Error ? err.message : "Failed to connect");
    } finally {
      setConnectingTo(null);
    }
  };

  const handleEndCall = async () => {
    if (!activeCall || endingCall) return;
    setEndingCall(true);

    try {
      const res = await fetch("/api/tavus", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeCall.conversationId }),
      });

      const { transcript } = (await res.json()) as {
        transcript: { role: string; content: string }[];
      };

      await onMemberTalked(activeCall.memberId, transcript);
      setTalkedTo((prev) => new Set([...prev, activeCall.memberId]));
      setActiveCall(null);
    } catch (err) {
      console.error("[FamilyGathering] End call error:", err);
    } finally {
      setEndingCall(false);
    }
  };

  const handleLeave = async () => {
    setLeaving(true);
    try {
      await onLeave();
    } catch {
      setLeaving(false);
    }
  };

  const progress = talkedTo.size;
  const allDone = progress === FAMILY_MEMBERS.length;

  // ── Active call view ──────────────────────────────────────────────────────
  if (activeCall) {
    return (
      <TavusVideoCall
        conversationUrl={activeCall.conversationUrl}
        scenarioName={`${activeCall.memberName} · Family Gathering`}
        onEnd={handleEndCall}
        ending={endingCall}
      />
    );
  }

  // ── Room view ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-stone-100">
      {/* ── Header ── */}
      <div className="bg-white border-b border-gray-100 px-5 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <span className="text-xl">🏡</span>
              The Family Gathering
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Move through the room · Speak with each family member
            </p>
          </div>

          {/* Progress dots */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              {FAMILY_MEMBERS.map((m) => (
                <div
                  key={m.id}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                    talkedTo.has(m.id)
                      ? `${m.color.dot} scale-110 shadow-sm`
                      : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] text-gray-400 font-medium">
              {progress} / {FAMILY_MEMBERS.length} conversations
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* ── Error ── */}
        {callError && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {callError}
          </div>
        )}

        {/* ── Room ── */}
        <div
          className="relative w-full rounded-3xl overflow-hidden border border-amber-200/60 shadow-2xl"
          style={{
            minHeight: "520px",
            background:
              "linear-gradient(155deg, #fefce8 0%, #fef9c3 35%, #fef3c7 65%, #fde68a 100%)",
          }}
        >
          {/* Woodgrain floor lines */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.06]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(92deg, #78350f 0px, #92400e 1px, transparent 1px, transparent 72px)",
            }}
          />

          {/* Fireplace glow (top-left) */}
          <div className="absolute top-0 left-0 w-40 h-40 bg-gradient-to-br from-orange-200/40 via-amber-100/20 to-transparent rounded-br-full pointer-events-none" />

          {/* Window light (bottom-center) */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-28 bg-gradient-to-t from-sky-100/30 to-transparent pointer-events-none" />

          {/* Central rug */}
          <div
            className="absolute pointer-events-none border-4 border-amber-300/25 rounded-full"
            style={{
              width: "180px",
              height: "110px",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          />
          <div
            className="absolute pointer-events-none border-2 border-amber-400/15 rounded-full"
            style={{
              width: "130px",
              height: "78px",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          />

          {/* ── Character Cards ── */}
          {FAMILY_MEMBERS.map((member) => {
            const talked = talkedTo.has(member.id);
            const connecting = connectingTo === member.id;
            const idle = !talked && !connecting && !connectingTo;

            return (
              <div
                key={member.id}
                className="absolute"
                style={{ ...member.cardStyle, width: "138px" }}
              >
                <div
                  onClick={() =>
                    idle && void handleTalkTo(member)
                  }
                  className={`
                    relative bg-white/92 backdrop-blur-sm rounded-2xl p-3 border shadow-md
                    transition-all duration-200
                    ${
                      talked
                        ? "border-green-200 opacity-70"
                        : connecting
                          ? `border-brand-300 shadow-xl scale-105 ring-2 ${member.color.ring}`
                          : idle
                            ? `border-white/80 hover:shadow-xl hover:scale-[1.04] cursor-pointer hover:ring-2 ${member.color.ring}`
                            : "border-white/60 opacity-60 cursor-not-allowed"
                    }
                  `}
                >
                  {/* "Talked" overlay */}
                  {talked && (
                    <div className="absolute inset-0 rounded-2xl bg-white/55 flex items-center justify-center z-10 backdrop-blur-[1px]">
                      <div className="flex flex-col items-center gap-1">
                        <CheckCircle2 size={22} className="text-green-500" />
                        <span className="text-[10px] font-bold text-green-600">
                          Great chat!
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Avatar */}
                  <div className="flex justify-center mb-2">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-[26px] ${member.color.zone}`}
                    >
                      {member.emoji}
                    </div>
                  </div>

                  {/* Name & relation */}
                  <div className="text-center">
                    <p className="text-[12px] font-bold text-gray-900 leading-tight">
                      {member.name}
                    </p>
                    <span
                      className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-full mt-1 ${member.color.badge}`}
                    >
                      {member.relation}
                    </span>
                  </div>

                  {/* Quote */}
                  <p className="text-[10px] text-gray-400 text-center mt-1.5 italic leading-tight">
                    &ldquo;{member.quote}&rdquo;
                  </p>

                  {/* Zone */}
                  <p className="text-[9px] text-gray-300 text-center mt-1 font-medium">
                    {member.zone}
                  </p>

                  {/* CTA */}
                  {!talked && (
                    <div className="mt-2.5">
                      {connecting ? (
                        <div className="flex items-center justify-center gap-1.5 py-1.5">
                          <Loader2 size={10} className="animate-spin text-brand-500" />
                          <span className="text-[10px] text-brand-600 font-semibold">
                            Connecting…
                          </span>
                        </div>
                      ) : (
                        <div
                          className={`w-full py-1.5 rounded-lg text-[10px] font-bold text-white text-center transition-colors ${
                            idle ? member.color.btn : "bg-gray-300"
                          }`}
                        >
                          Walk over →
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Bottom actions ── */}
        <div className="mt-7 flex flex-col items-center gap-3">
          <button
            onClick={handleLeave}
            disabled={leaving}
            className={`h-12 px-7 rounded-2xl font-bold text-sm flex items-center gap-2.5 transition-all shadow-sm ${
              allDone
                ? "bg-brand-600 text-white hover:bg-brand-700 shadow-brand-sm"
                : "bg-gray-900 text-white hover:bg-gray-800"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {leaving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Wrapping up…
              </>
            ) : allDone ? (
              <>
                <Sparkles size={15} />
                Get your feedback
              </>
            ) : (
              <>
                <LogOut size={14} />
                Leave the gathering
              </>
            )}
          </button>

          {!allDone && (
            <p className="text-xs text-gray-400 text-center">
              Talk to all {FAMILY_MEMBERS.length} family members for the most
              detailed feedback
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
