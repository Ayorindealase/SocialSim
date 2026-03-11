import { action, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

const FEEDBACK_SYSTEM_PROMPT = `You are a compassionate social skills coach analyzing a practice conversation session for an autistic adult.

Your analysis must:
1. Be encouraging and strengths-based
2. Provide specific, actionable feedback
3. Focus on observable behaviors, not personality
4. Use clear, direct language
5. Acknowledge effort and progress

You will analyze the conversation and return a JSON object with this exact structure:
{
  "overallScore": <number 1-100>,
  "socialCuesScore": <number 1-100, ability to read and respond to social cues>,
  "verbalScore": <number 1-100, verbal communication clarity and appropriateness>,
  "emotionalScore": <number 1-100, emotional regulation and empathy>,
  "summary": "<2-3 sentences summarizing the session>",
  "strengths": ["<specific strength 1>", "<specific strength 2>", "<specific strength 3>"],
  "improvements": [
    { "area": "<area>", "suggestion": "<actionable suggestion>", "example": "<example of better response>" }
  ],
  "keyMoments": [
    { "moment": "<description>", "type": "positive|growth", "explanation": "<why this matters>" }
  ]
}

Return ONLY the JSON object, no other text.`;

export const get = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("feedback")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .unique();
  },
});

export const store = mutation({
  args: {
    sessionId: v.id("sessions"),
    overallScore: v.number(),
    socialCuesScore: v.number(),
    verbalScore: v.number(),
    emotionalScore: v.number(),
    summary: v.string(),
    strengths: v.array(v.string()),
    improvements: v.array(
      v.object({ area: v.string(), suggestion: v.string(), example: v.string() })
    ),
    keyMoments: v.array(
      v.object({
        moment: v.string(),
        type: v.union(v.literal("positive"), v.literal("growth")),
        explanation: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("feedback", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const generate = action({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const session = await ctx.runQuery(api.sessions.getById, {
      id: args.sessionId,
    });
    if (!session || !session.scenario) throw new Error("Session not found");

    const messages = await ctx.runQuery(api.messages.list, {
      sessionId: args.sessionId,
    });

    if (messages.length < 2) {
      return await ctx.runMutation(api.feedback.store, {
        sessionId: args.sessionId,
        overallScore: 0,
        socialCuesScore: 0,
        verbalScore: 0,
        emotionalScore: 0,
        summary: "Session was too brief to analyze.",
        strengths: ["You started the session — that takes courage!"],
        improvements: [],
        keyMoments: [],
      });
    }

    const { default: OpenAI } = await import("openai");
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const conversationText = messages
      .map((m) => `${m.role === "user" ? "User" : "AI Character"}: ${m.content}`)
      .join("\n");

    const prompt = `Analyze this ${session.scenario.difficulty} ${session.scenario.type} practice session:\n\n${conversationText}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: FEEDBACK_SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      max_tokens: 1000,
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const data = JSON.parse(response.choices[0].message.content ?? "{}");

    return await ctx.runMutation(api.feedback.store, {
      sessionId: args.sessionId,
      overallScore: data.overallScore ?? 0,
      socialCuesScore: data.socialCuesScore ?? 0,
      verbalScore: data.verbalScore ?? 0,
      emotionalScore: data.emotionalScore ?? 0,
      summary: data.summary ?? "",
      strengths: data.strengths ?? [],
      improvements: data.improvements ?? [],
      keyMoments: data.keyMoments ?? [],
    });
  },
});
