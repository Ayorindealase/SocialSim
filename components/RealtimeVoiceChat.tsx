"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, PhoneOff, Loader2, Radio, Volume2, AlertCircle } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

type ConnectionState = "idle" | "connecting" | "listening" | "userSpeaking" | "aiSpeaking" | "error";

interface RealtimeVoiceChatProps {
  sessionId: Id<"sessions">;
  disabled?: boolean;
}

export function RealtimeVoiceChat({ sessionId, disabled }: RealtimeVoiceChatProps) {
  const addMessage = useMutation(api.messages.add);

  const [state, setState] = useState<ConnectionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [liveUserTranscript, setLiveUserTranscript] = useState<string>("");
  const [liveAssistantTranscript, setLiveAssistantTranscript] = useState<string>("");
  const [micLevel, setMicLevel] = useState(0);
  const [connectionState, setConnectionState] = useState<string>("new");
  const [recentEvents, setRecentEvents] = useState<string[]>([]);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
  const stateRef = useRef<ConnectionState>("idle");

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micAnimationFrameRef = useRef<number | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const userQueueRef = useRef<string[]>([]);
  const assistantByResponseIdRef = useRef<Map<string, string>>(new Map());
  const isOpenRef = useRef<boolean>(false);
  const localSpeechActiveRef = useRef(false);
  const localSpeechStartMsRef = useRef(0);
  const lastVoiceMsRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    return () => {
      void disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleServerEvent = async (event: Record<string, unknown>) => {
    const type = String(event.type ?? "");
    setRecentEvents((prev) => [...prev, type].slice(-12));

    if (type === "conversation.item.created") {
      const item = event.item as
        | {
            role?: string;
            type?: string;
            content?: Array<{ text?: string; transcript?: string }>;
          }
        | undefined;

      if (item?.type === "message" && item.role === "user") {
        const transcript = (item.content ?? [])
          .map((c) => (c.transcript ?? c.text ?? "").trim())
          .filter(Boolean)
          .join(" ")
          .trim();
        if (transcript) {
          userQueueRef.current.push(transcript);
          setLiveUserTranscript(transcript);
        }
      }
      return;
    }

    if (type === "conversation.item.input_audio_transcription.failed") {
      const err = event.error as
        | {
            message?: string;
            type?: string;
            code?: string;
          }
        | undefined;
      const msg = err?.message ?? err?.code ?? err?.type ?? "Input transcription failed";
      setTranscriptionError(msg);
      return;
    }

    if (type === "input_audio_buffer.speech_started") {
      setState("userSpeaking");
      return;
    }

    if (type === "input_audio_buffer.speech_stopped") {
      setState("listening");
      setLiveUserTranscript("");
      return;
    }

    if (type === "output_audio_buffer.started") {
      setState("aiSpeaking");
      return;
    }

    if (type === "output_audio_buffer.stopped" || type === "output_audio_buffer.cleared") {
      setState("listening");
      setLiveAssistantTranscript("");
      return;
    }

    if (type === "conversation.item.input_audio_transcription.completed") {
      const transcript = String(event.transcript ?? "").trim();
      if (transcript) {
        userQueueRef.current.push(transcript);
      }
      return;
    }

    if (type === "conversation.item.input_audio_transcription.delta") {
      const delta = String(event.delta ?? "");
      if (delta) {
        setLiveUserTranscript((prev) => prev + delta);
      }
      return;
    }

    if (type === "response.audio_transcript.delta") {
      const responseId = String(event.response_id ?? "");
      const delta = String(event.delta ?? "");
      if (!responseId || !delta) return;

      const prior = assistantByResponseIdRef.current.get(responseId) ?? "";
      const next = prior + delta;
      assistantByResponseIdRef.current.set(responseId, next);
      setLiveAssistantTranscript(next);
      return;
    }

    if (type === "response.audio_transcript.done") {
      const responseId = String(event.response_id ?? "");
      const transcriptFromEvent = String(event.transcript ?? "").trim();
      const transcript =
        transcriptFromEvent || assistantByResponseIdRef.current.get(responseId)?.trim() || "";

      assistantByResponseIdRef.current.delete(responseId);
      setLiveAssistantTranscript(transcript);

      const userText = userQueueRef.current.shift()?.trim() ?? "";

      try {
        if (userText) {
          await addMessage({ sessionId, role: "user", content: userText });
        }
        if (transcript) {
          await addMessage({ sessionId, role: "assistant", content: transcript });
        }
      } catch {
        // Keep realtime conversation running even if persistence fails.
      }
      return;
    }

    if (type === "response.text.delta") {
      const delta = String(event.delta ?? "");
      if (delta) {
        setLiveAssistantTranscript((prev) => prev + delta);
      }
      return;
    }

    if (type === "response.text.done") {
      const text = String(event.text ?? "").trim();
      if (text) {
        setLiveAssistantTranscript(text);
      }
      return;
    }

    if (type === "response.output_item.done") {
      const item = event.item as
        | {
            type?: string;
            role?: string;
            content?: Array<{ text?: string; transcript?: string }>;
          }
        | undefined;
      if (item?.type === "message" && item.role === "assistant") {
        const assistantText = (item.content ?? [])
          .map((c) => (c.transcript ?? c.text ?? "").trim())
          .filter(Boolean)
          .join(" ")
          .trim();
        if (assistantText) {
          setLiveAssistantTranscript(assistantText);
        }
      }
      return;
    }

    if (type === "response.done") {
      const response = event.response as
        | {
            output?: Array<{
              type?: string;
              role?: string;
              content?: Array<{ text?: string; transcript?: string }>;
            }>;
          }
        | undefined;

      const assistantText = (response?.output ?? [])
        .filter((item) => item.type === "message" && item.role === "assistant")
        .flatMap((item) => item.content ?? [])
        .map((c) => (c.transcript ?? c.text ?? "").trim())
        .filter(Boolean)
        .join(" ")
        .trim();

      if (assistantText && !liveAssistantTranscript.trim()) {
        setLiveAssistantTranscript(assistantText);
      }
      return;
    }

    if (type === "error") {
      setState("error");
      const err = event.error as Record<string, unknown> | undefined;
      setError(String(err?.message ?? "Realtime voice error"));
    }
  };

  const connect = async () => {
    if (disabled || isOpenRef.current) return;

    setError(null);
    setState("connecting");

    try {
      const tokenResponse = await fetch("/api/realtime/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!tokenResponse.ok) {
        const body = (await tokenResponse.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? "Failed to start realtime session");
      }

      const tokenData = (await tokenResponse.json()) as {
        clientSecret: string;
        model: string;
        transcriptionModel?: string;
      };

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = stream;

      const firstTrack = stream.getAudioTracks()[0];
      if (!firstTrack) {
        throw new Error("No microphone audio track found");
      }
      firstTrack.enabled = true;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const updateMicLevel = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
        const level = Math.min(100, Math.round((avg / 64) * 100));
        setMicLevel(level);

        // Fallback turn detection if server VAD events are not emitted.
        const dcOpen = dataChannelRef.current?.readyState === "open";
        if (dcOpen && stateRef.current !== "connecting" && stateRef.current !== "error") {
          const now = Date.now();
          const speakingThreshold = 10;

          if (level >= speakingThreshold) {
            if (!localSpeechActiveRef.current) {
              localSpeechActiveRef.current = true;
              localSpeechStartMsRef.current = now;
              setState("userSpeaking");
            }
            lastVoiceMsRef.current = now;
          }

          const speechDuration = now - localSpeechStartMsRef.current;
          const silenceDuration = now - lastVoiceMsRef.current;
          const shouldReturnToListening =
            localSpeechActiveRef.current &&
            speechDuration > 250 &&
            silenceDuration > 550;

          if (shouldReturnToListening) {
            localSpeechActiveRef.current = false;
            setState("listening");
          }
        }

        micAnimationFrameRef.current = requestAnimationFrame(updateMicLevel);
      };
      updateMicLevel();

      const pc = new RTCPeerConnection();
      peerConnectionRef.current = pc;
      pc.onconnectionstatechange = () => {
        setConnectionState(pc.connectionState);
      };

      const remoteAudio = new Audio();
      remoteAudio.autoplay = true;
      remoteAudio.setAttribute("playsinline", "true");
      remoteAudioRef.current = remoteAudio;

      pc.ontrack = (event) => {
        const stream = event.streams[0];
        if (stream) {
          remoteAudio.srcObject = stream;
        }
      };

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const dc = pc.createDataChannel("oai-events");
      dataChannelRef.current = dc;

      dc.onopen = () => {
        isOpenRef.current = true;
        setState("listening");
        setTranscriptionError(null);

        // Re-apply key realtime session settings from client side for reliability.
        dc.send(
          JSON.stringify({
            type: "session.update",
            session: {
              turn_detection: {
                type: "server_vad",
                create_response: true,
                interrupt_response: false,
                threshold: 0.5,
                prefix_padding_ms: 250,
                silence_duration_ms: 650,
              },
              input_audio_transcription: {
                model: tokenData.transcriptionModel ?? "gpt-4o-mini-transcribe",
              },
            },
          })
        );

        // Kick off a natural opener so the conversation starts immediately.
        dc.send(
          JSON.stringify({
            type: "response.create",
            response: {
              instructions:
                "Start with a brief, natural opening line in English for this scenario and invite the user to respond.",
            },
          })
        );
      };

      dc.onclose = () => {
        isOpenRef.current = false;
        setState("idle");
      };

      dc.onerror = () => {
        setState("error");
        setError("Realtime data channel error");
      };

      dc.onmessage = (message) => {
        try {
          const parsed = JSON.parse(message.data) as Record<string, unknown>;
          void handleServerEvent(parsed);
        } catch {
          // Ignore malformed server events
        }
      };

      const waitForIceGatheringComplete = async () => {
        if (pc.iceGatheringState === "complete") return;

        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => {
            pc.removeEventListener("icegatheringstatechange", onStateChange);
            resolve();
          }, 2500);

          const onStateChange = () => {
            if (pc.iceGatheringState === "complete") {
              clearTimeout(timeout);
              pc.removeEventListener("icegatheringstatechange", onStateChange);
              resolve();
            }
          };

          pc.addEventListener("icegatheringstatechange", onStateChange);
        });
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGatheringComplete();

      const localSdp = pc.localDescription?.sdp;
      if (!localSdp) {
        throw new Error("Failed to generate local SDP");
      }

      const sdpResponse = await fetch(
        `https://api.openai.com/v1/realtime?model=${encodeURIComponent(tokenData.model)}`,
        {
          method: "POST",
          body: localSdp,
          headers: {
            Authorization: `Bearer ${tokenData.clientSecret}`,
            "Content-Type": "application/sdp",
          },
        }
      );

      if (!sdpResponse.ok) {
        throw new Error("Failed to establish realtime audio stream");
      }

      const answerSdp = await sdpResponse.text();
      await pc.setRemoteDescription({
        type: "answer",
        sdp: answerSdp,
      });
    } catch (err) {
      setState("error");
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to realtime voice conversation"
      );
      await disconnect();
    }
  };

  const disconnect = async () => {
    dataChannelRef.current?.close();
    dataChannelRef.current = null;

    if (peerConnectionRef.current) {
      peerConnectionRef.current.getSenders().forEach((sender) => sender.track?.stop());
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (micAnimationFrameRef.current !== null) {
      cancelAnimationFrame(micAnimationFrameRef.current);
      micAnimationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
      remoteAudioRef.current = null;
    }

    assistantByResponseIdRef.current.clear();
    userQueueRef.current = [];
    localSpeechActiveRef.current = false;
    localSpeechStartMsRef.current = 0;
    lastVoiceMsRef.current = 0;
    setLiveUserTranscript("");
    setLiveAssistantTranscript("");
    setRecentEvents([]);
    setTranscriptionError(null);
    setMicLevel(0);
    setConnectionState("new");
    isOpenRef.current = false;
    setState("idle");
  };

  const stateLabel =
    state === "idle"
      ? "Disconnected"
      : state === "connecting"
        ? "Connecting..."
        : state === "userSpeaking"
          ? "You are speaking"
          : state === "aiSpeaking"
            ? "AI is speaking"
            : state === "error"
              ? "Connection error"
              : "Live conversation";

  return (
    <div className="w-full space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
      {transcriptionError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Transcription warning:</span> {transcriptionError}
        </div>
      )}

      <div className="surface-soft rounded-2xl px-5 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {state === "connecting" ? (
              <Loader2 size={15} className="animate-spin text-brand-600" />
            ) : state === "aiSpeaking" ? (
              <Volume2 size={15} className="text-emerald-600" />
            ) : state === "userSpeaking" ? (
              <Radio size={15} className="text-red-500" />
            ) : (
              <Mic size={15} className="text-brand-600" />
            )}
            <p className="text-sm font-semibold text-slate-800">{stateLabel}</p>
          </div>

          {state === "idle" || state === "error" ? (
            <button
              onClick={() => void connect()}
              disabled={disabled}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Start live voice
            </button>
          ) : (
            <button
              onClick={() => void disconnect()}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 inline-flex items-center gap-1.5"
            >
              <PhoneOff size={12} />
              Disconnect
            </button>
          )}
        </div>

        {(state === "listening" || state === "userSpeaking" || state === "aiSpeaking") && (
          <div className="mt-4 space-y-2">
            <div>
              <p className="text-[11px] text-slate-500 mb-1">Mic input level</p>
              <div className="h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-500 to-teal-500 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Connection: <span className="font-medium text-slate-700">{connectionState}</span>
            </p>
          </div>
        )}

        {(liveUserTranscript || liveAssistantTranscript) && (
          <div className="mt-4 space-y-2">
            {liveUserTranscript && (
              <p className="rounded-lg border border-slate-200 bg-slate-100/70 px-3 py-2 text-xs text-slate-700">
                <span className="font-semibold">You:</span> {liveUserTranscript}
              </p>
            )}
            {liveAssistantTranscript && (
              <p className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-900">
                <span className="font-semibold">AI:</span> {liveAssistantTranscript}
              </p>
            )}
          </div>
        )}

        {recentEvents.length > 0 && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-100/70 px-3 py-2">
            <p className="text-[11px] text-slate-500 mb-1">Realtime events</p>
            <p className="text-[11px] text-slate-700 break-words">
              {recentEvents.join(" | ")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
