"use client";

import { use } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { FamilyGatheringRoom } from "@/components/FamilyGatheringRoom";
import { Loader2 } from "lucide-react";

export default function FamilyGatheringPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sessionId = id as Id<"sessions">;

  const session = useQuery(api.sessions.getById, { id: sessionId });
  const addMessage = useMutation(api.messages.add);
  const completeSession = useMutation(api.sessions.complete);
  const generateFeedback = useAction(api.feedback.generate);

  const handleMemberTalked = async (
    _memberId: string,
    transcript: { role: string; content: string }[]
  ) => {
    for (const msg of transcript) {
      await addMessage({
        sessionId,
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }
  };

  const handleLeave = async () => {
    await completeSession({ id: sessionId });
    await generateFeedback({ sessionId });
    router.push(`/feedback/${sessionId}`);
  };

  if (session === undefined) {
    return (
      <div className="flex items-center justify-center h-screen bg-stone-100">
        <Loader2 size={20} className="animate-spin text-gray-300" />
      </div>
    );
  }

  return (
    <FamilyGatheringRoom
      sessionId={sessionId}
      onMemberTalked={handleMemberTalked}
      onLeave={handleLeave}
    />
  );
}
