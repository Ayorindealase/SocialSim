"use client";

import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState, useRef, useEffect } from "react";
import { Brain, Send, CheckCheck } from "lucide-react";

interface ChatInterfaceProps {
  sessionId: Id<"sessions">;
  scenarioId: Id<"scenarios">;
  onComplete: () => void;
}

export function ChatInterface({
  sessionId,
  scenarioId,
  onComplete,
}: ChatInterfaceProps) {
  const messages = useQuery(api.messages.list, { sessionId });
  const sendMessage = useAction(api.scenarios.chat);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  // Optimistic message: shown instantly before Convex round-trip completes
  const [optimisticText, setOptimisticText] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, optimisticText]);

  // Once the real message arrives from Convex, drop the optimistic copy
  useEffect(() => {
    if (!optimisticText || !messages) return;
    const alreadySaved = messages.some(
      (m: (typeof messages)[number]) => m.role === "user" && m.content === optimisticText
    );
    if (alreadySaved) setOptimisticText(null);
  }, [messages, optimisticText]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;

    setInput("");
    setSending(true);
    setOptimisticText(text); // show instantly
    try {
      await sendMessage({
        sessionId,
        scenarioId,
        messages: (messages ?? []).map((m: (typeof messages)[number]) => ({
          role: m.role,
          content: m.content,
        })),
        userMessage: text,
      });
    } catch (err) {
      console.error(err);
      setOptimisticText(null); // remove on error
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  return (
    <div className="flex flex-col h-full bg-transparent">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4 scrollbar-hide">
        {messages === undefined ? (
          <div className="flex justify-center py-8">
            <div className="flex gap-1.5">
              {[0, 150, 300].map((d) => (
                <span
                  key={d}
                  className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"
                  style={{ animationDelay: `${d}ms` }}
                />
              ))}
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-brand-600 flex items-center justify-center mb-4 shadow-brand-sm">
              <Brain size={24} className="text-white" />
            </div>
            <p className="font-semibold text-gray-800 text-sm mb-1">
              Ready when you are
            </p>
            <p className="text-xs text-gray-400 max-w-[200px]">
              Type your opening message to start the practice session.
            </p>
          </div>
        ) : (
          [
            ...messages,
            // Optimistic user message — shown until Convex confirms it
            ...(optimisticText
              ? [{ _id: "optimistic" as const, role: "user" as const, content: optimisticText }]
              : []),
          ].map((msg, i, arr) => {
            const isUser = msg.role === "user";
            const isLast = i === arr.length - 1;
            return (
              <div
                key={msg._id}
                className={`flex items-end gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}
              >
                {/* AI avatar */}
                {!isUser && (
                  <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shrink-0 shadow-sm">
                    <Brain size={13} className="text-white" />
                  </div>
                )}

                <div className="flex flex-col gap-1 max-w-[72%]">
                  {!isUser && i === 0 && (
                    <span className="text-[11px] text-gray-400 font-medium ml-1 mb-0.5">
                      AI Partner
                    </span>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-slate-900 text-white rounded-br-sm"
                        : "bg-white/90 border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                  {/* Read receipt for last user message */}
                  {isUser && isLast && (
                    <div className="flex justify-end">
                      <CheckCheck size={12} className="text-slate-400" />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        {sending && (
          <div className="flex items-end gap-2.5 justify-start">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center shrink-0 shadow-sm">
              <Brain size={13} className="text-white" />
            </div>
            <div className="bg-white/90 border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3.5 shadow-sm">
              <div className="flex gap-1 items-center">
                <span
                  className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="border-t border-slate-200 bg-white/80 backdrop-blur-sm px-4 py-3">
        <div className="flex items-end gap-2.5">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Type your message…"
              className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent min-h-[48px] max-h-[120px] leading-relaxed transition-all bg-white placeholder:text-slate-400"
              rows={1}
              disabled={sending}
            />
          </div>

          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="w-11 h-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0"
          >
            <Send size={15} />
          </button>

          <button
            onClick={onComplete}
            className="h-11 px-4 bg-brand-600 text-white rounded-2xl text-xs font-bold hover:bg-brand-700 transition-colors shrink-0 whitespace-nowrap"
          >
            End session
          </button>
        </div>
        <p className="text-[11px] text-slate-400 mt-2 pl-1">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
