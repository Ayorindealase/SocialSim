"use client";

import { useState, useRef } from "react";
import { Mic, Radio, Brain, Volume2 } from "lucide-react";

type Stage = "idle" | "recording" | "transcribing" | "thinking" | "speaking";

interface VoiceRecorderProps {
  onResult: (transcript: string, aiText: string, audioBase64: string) => void;
  sessionId: string;
  disabled?: boolean;
}

const STAGE_CONFIG: Record<
  Stage,
  { label: string; sub: string; icon: React.ElementType; color: string; bg: string; pulse: boolean }
> = {
  idle: {
    label: "Hold to speak",
    sub: "Release when done — AI responds with voice",
    icon: Mic,
    color: "text-white",
    bg: "bg-brand-600 hover:bg-brand-700",
    pulse: false,
  },
  recording: {
    label: "Listening…",
    sub: "Release to send",
    icon: Radio,
    color: "text-white",
    bg: "bg-red-500",
    pulse: true,
  },
  transcribing: {
    label: "Transcribing…",
    sub: "Converting your speech to text",
    icon: Mic,
    color: "text-brand-600",
    bg: "bg-brand-50",
    pulse: false,
  },
  thinking: {
    label: "AI is thinking…",
    sub: "Generating a response",
    icon: Brain,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    pulse: true,
  },
  speaking: {
    label: "AI is speaking…",
    sub: "Playing audio response",
    icon: Volume2,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    pulse: false,
  },
};

export function VoiceRecorder({
  onResult,
  sessionId,
  disabled,
}: VoiceRecorderProps) {
  const [stage, setStage] = useState<Stage>("idle");
  const [transcript, setTranscript] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const isProcessing = stage !== "idle" && stage !== "recording";
  const cfg = STAGE_CONFIG[stage];

  const startRecording = async () => {
    if (disabled || isProcessing) return;
    setError(null);
    setTranscript(null);
    setAiPreview(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await sendAudio(blob);
      };

      mediaRecorder.start();
      setStage("recording");
    } catch {
      setError("Microphone access denied. Please allow mic permissions.");
    }
  };

  const stopRecording = () => {
    if (stage !== "recording") return;
    mediaRecorderRef.current?.stop();
    setStage("transcribing");
  };

  const sendAudio = async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append("audio", blob, "recording.webm");
      formData.append("sessionId", sessionId);

      const res = await fetch("/api/voice", {
        method: "POST",
        body: formData,
      });

      if (!res.ok || !res.body) {
        throw new Error(`Voice API error: ${res.status}`);
      }

      // Read SSE stream
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));

            switch (data.stage) {
              case "transcribing":
                setStage("transcribing");
                break;

              case "thinking":
                setStage("thinking");
                setTranscript(data.transcript);
                break;

              case "speaking":
                setStage("speaking");
                setAiPreview(data.aiText);
                break;

              case "done":
                onResult(data.transcript, data.aiText, data.audioBase64);
                // Stay on "speaking" until audio finishes — parent resets
                setTimeout(() => {
                  setStage("idle");
                  setTranscript(null);
                  setAiPreview(null);
                }, 500);
                break;

              case "error":
                throw new Error(data.error);
            }
          } catch (parseErr) {
            if (parseErr instanceof SyntaxError) continue;
            throw parseErr;
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice processing failed");
      setStage("idle");
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-xs mx-auto">
      {/* Error */}
      {error && (
        <div className="w-full text-red-600 text-sm bg-red-50 border border-red-200 px-4 py-3 rounded-xl text-center">
          {error}
        </div>
      )}

      {/* Stage indicator card */}
      <div className="w-full bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 min-h-[80px] flex flex-col items-center justify-center gap-1 transition-all duration-300">
        <div className="flex items-center gap-2">
          <cfg.icon size={15} className={cfg.color} />
          <span className={`text-sm font-semibold ${cfg.color}`}>
            {cfg.label}
          </span>
          {cfg.pulse && (
            <span className="flex gap-0.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`w-1 h-1 rounded-full ${
                    stage === "thinking" ? "bg-indigo-400" : "bg-red-400"
                  } animate-bounce`}
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400 text-center">{cfg.sub}</p>

        {/* Show transcript when known */}
        {transcript && stage !== "idle" && (
          <div className="mt-2 w-full bg-gray-50 rounded-lg px-3 py-2 text-xs text-gray-600 italic border border-gray-100 text-center">
            &ldquo;{transcript}&rdquo;
          </div>
        )}

        {/* Show AI preview while speaking */}
        {aiPreview && stage === "speaking" && (
          <div className="mt-2 w-full bg-emerald-50 rounded-lg px-3 py-2 text-xs text-emerald-800 border border-emerald-100 text-center">
            {aiPreview}
          </div>
        )}
      </div>

      {/* Waveform — animated when recording, static otherwise */}
      <div className="flex items-center gap-[3px] h-8">
        {Array.from({ length: 9 }).map((_, i) => {
          const isActive = stage === "recording";
          const isSpeaking = stage === "speaking";
          return (
            <div
              key={i}
              className={`w-[3px] rounded-full transition-colors duration-300 ${
                isActive
                  ? "bg-red-400"
                  : isSpeaking
                    ? "bg-emerald-400"
                    : "bg-gray-200"
              }`}
              style={{
                height: isActive || isSpeaking ? "100%" : `${25 + (i % 4) * 18}%`,
                animationName: isActive || isSpeaking ? "wave-bar" : "none",
                animationDuration: "0.8s",
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationDelay: `${i * 0.09}s`,
              }}
            />
          );
        })}
      </div>

      {/* Main button */}
      <div className="relative">
        {/* Pulse ring when recording */}
        {stage === "recording" && (
          <span className="absolute inset-0 rounded-full bg-red-300 opacity-60 animate-ping" />
        )}

        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={(e) => { e.preventDefault(); startRecording(); }}
          onTouchEnd={(e) => { e.preventDefault(); stopRecording(); }}
          disabled={disabled || isProcessing}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 select-none focus:outline-none shadow-lg ${cfg.bg} ${
            isProcessing ? "cursor-not-allowed opacity-70 scale-95" : "hover:scale-105 active:scale-95"
          }`}
        >
          <cfg.icon size={26} className={cfg.color} />
        </button>
      </div>
    </div>
  );
}
