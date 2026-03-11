"use client";

import { useState, useEffect, useRef } from "react";
import { Brain, PhoneOff, Clock } from "lucide-react";

interface TavusVideoCallProps {
  conversationUrl: string;
  scenarioName: string;
  onEnd: () => void;
  ending?: boolean;
}

export function TavusVideoCall({
  conversationUrl,
  scenarioName,
  onEnd,
  ending = false,
}: TavusVideoCallProps) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());

  useEffect(() => {
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)),
      1000
    );
    return () => clearInterval(id);
  }, []);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">
      {/* Top overlay bar */}
      <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-5 pt-5 pb-3 bg-gradient-to-b from-black/70 to-transparent pointer-events-none">
        <div className="flex items-center gap-2.5 bg-black/55 backdrop-blur-xl border border-white/10 rounded-2xl px-4 py-2.5 pointer-events-auto">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shrink-0">
            <Brain size={13} className="text-white" />
          </div>
          <span className="text-white text-sm font-semibold font-display">{scenarioName}</span>
          <span className="text-white/40 text-xs">·</span>
          <div className="flex items-center gap-1 text-white/60 text-xs">
            <Clock size={11} />
            <span className="font-mono">{formatTime(elapsed)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-black/55 border border-white/10 backdrop-blur-xl rounded-full px-3 py-1.5 pointer-events-auto">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-white text-xs font-bold tracking-wide">LIVE</span>
        </div>
      </div>

      {/* Video iframe — fills the entire screen */}
      <iframe
        src={conversationUrl}
        allow="camera; microphone; autoplay; display-capture; fullscreen"
        className="w-full h-full border-0"
        style={{ background: "#000" }}
      />

      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-center pb-8 pt-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none">
        <button
          onClick={onEnd}
          disabled={ending}
          className="pointer-events-auto h-12 px-7 bg-rose-600 text-white rounded-full font-bold text-sm flex items-center gap-2.5 hover:bg-rose-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-xl"
        >
          <PhoneOff size={16} />
          {ending ? "Ending…" : "End Session"}
        </button>
      </div>

      {/* Ending overlay */}
      {ending && (
        <div className="absolute inset-0 bg-black/80 z-20 flex flex-col items-center justify-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg">
            <Brain size={28} className="text-white animate-pulse" />
          </div>
          <div className="text-center">
            <p className="font-bold text-white text-lg">Wrapping up your session…</p>
            <p className="text-sm text-white/60 mt-1">
              Saving transcript · Generating personalised feedback
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
