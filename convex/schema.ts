import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    createdAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  scenarios: defineTable({
    userId: v.id("users"),
    type: v.string(),
    difficulty: v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("advanced")
    ),
    context: v.optional(v.string()),
    generatedPrompt: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  sessions: defineTable({
    userId: v.id("users"),
    scenarioId: v.id("scenarios"),
    mode: v.union(v.literal("text"), v.literal("voice"), v.literal("video")),
    status: v.union(
      v.literal("active"),
      v.literal("completed"),
      v.literal("abandoned")
    ),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_user_status", ["userId", "status"]),

  messages: defineTable({
    sessionId: v.id("sessions"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),

  feedback: defineTable({
    sessionId: v.id("sessions"),
    overallScore: v.number(),
    socialCuesScore: v.number(),
    verbalScore: v.number(),
    emotionalScore: v.number(),
    summary: v.string(),
    strengths: v.array(v.string()),
    improvements: v.array(
      v.object({
        area: v.string(),
        suggestion: v.string(),
        example: v.string(),
      })
    ),
    keyMoments: v.array(
      v.object({
        moment: v.string(),
        type: v.union(v.literal("positive"), v.literal("growth")),
        explanation: v.string(),
      })
    ),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),
});
