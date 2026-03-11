import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(20);

    return await Promise.all(
      sessions.map(async (session) => {
        const scenario = await ctx.db.get(session.scenarioId);
        const feedback = await ctx.db
          .query("feedback")
          .withIndex("by_session", (q) => q.eq("sessionId", session._id))
          .unique();
        return { ...session, scenario, feedback };
      })
    );
  },
});

export const getById = query({
  args: { id: v.id("sessions") },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.id);
    if (!session) return null;
    const scenario = await ctx.db.get(session.scenarioId);
    return { ...session, scenario };
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    scenarioId: v.id("scenarios"),
    mode: v.union(v.literal("text"), v.literal("voice"), v.literal("video")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("sessions", {
      userId: args.userId,
      scenarioId: args.scenarioId,
      mode: args.mode,
      status: "active",
      startedAt: Date.now(),
    });
  },
});

export const complete = mutation({
  args: { id: v.id("sessions") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "completed",
      completedAt: Date.now(),
    });
  },
});

export const abandon = mutation({
  args: { id: v.id("sessions") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      status: "abandoned",
      completedAt: Date.now(),
    });
  },
});
