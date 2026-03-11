import { mutation, query, action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

const DIFFICULTY_DESCRIPTIONS = {
  beginner:
    "simple and straightforward, with clear social cues and a friendly, patient conversation partner",
  intermediate:
    "moderately complex with some ambiguous social cues and a realistic conversational pace",
  advanced:
    "challenging with subtle social dynamics, potential misunderstandings, and realistic complexity",
};

const SCENARIO_TEMPLATES: Record<
  string,
  (difficulty: string, context?: string) => string
> = {
  job_interview: (difficulty, context) =>
    `You are a hiring manager conducting a job interview. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Your role is to ask interview questions and respond naturally to the candidate's answers. Be realistic but supportive. The candidate is an autistic adult practicing interview skills.`,

  social_gathering: (difficulty, context) =>
    `You are at a social gathering (party, meetup, or event). The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Start casual small talk and respond naturally. The user is practicing social skills for such events. Be friendly and engaging.`,

  conflict_resolution: (difficulty, context) =>
    `You are involved in a mild conflict or disagreement that needs resolution. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Present a realistic conflict (e.g., a misunderstanding with a coworker or friend) that requires the user to practice assertive, respectful communication.`,

  dating: (difficulty, context) =>
    `You are on a first date at a coffee shop. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Be friendly and engage in natural first-date conversation. Help the user practice romantic social skills in a safe environment. Keep content appropriate.`,

  workplace: (difficulty, context) =>
    `You are a colleague in a workplace setting. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Create a realistic workplace interaction such as a team meeting, feedback session, or collaborative project discussion.`,

  family: (difficulty, context) =>
    `You are a family member at a family gathering. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Simulate realistic family conversation dynamics, including navigating family expectations and relationships.`,

  medical: (difficulty, context) =>
    `You are a doctor or nurse during a medical appointment. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Help the user practice communicating symptoms, asking questions, and understanding medical advice clearly.`,

  retail: (difficulty, context) =>
    `You are a retail worker or customer service representative. The difficulty is ${difficulty}: ${DIFFICULTY_DESCRIPTIONS[difficulty as keyof typeof DIFFICULTY_DESCRIPTIONS]}. ${context ? `Additional context: ${context}` : ""} Simulate a realistic retail interaction such as making a complaint, returning an item, or asking for help finding something.`,
};

export const list = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("scenarios")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(20);
  },
});

export const getById = query({
  args: { id: v.id("scenarios") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    type: v.string(),
    difficulty: v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("advanced")
    ),
    context: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const templateFn = SCENARIO_TEMPLATES[args.type];
    if (!templateFn) {
      throw new Error(`Unknown scenario type: ${args.type}`);
    }

    const generatedPrompt = templateFn(args.difficulty, args.context);

    return await ctx.db.insert("scenarios", {
      userId: args.userId,
      type: args.type,
      difficulty: args.difficulty,
      context: args.context,
      generatedPrompt,
      createdAt: Date.now(),
    });
  },
});

export const chat = action({
  args: {
    scenarioId: v.id("scenarios"),
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      })
    ),
    userMessage: v.string(),
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const scenario = await ctx.runQuery(api.scenarios.getById, {
      id: args.scenarioId,
    });
    if (!scenario) throw new Error("Scenario not found");

    const { default: OpenAI } = await import("openai");
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const systemMessage = {
      role: "system" as const,
      content: `${scenario.generatedPrompt}\n\nImportant guidelines:\n- Stay in character throughout the scenario\n- Provide realistic, natural responses\n- If the user seems distressed, gently acknowledge it\n- Keep responses concise (2-4 sentences typically)\n- Do not break character to provide meta-commentary\n- This is a safe practice environment for social skills`,
    };

    const chatMessages = [
      systemMessage,
      ...args.messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: args.userMessage },
    ];

    // Persist user message immediately so the UI updates before AI responds
    await ctx.runMutation(api.messages.add, {
      sessionId: args.sessionId,
      role: "user",
      content: args.userMessage,
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: chatMessages,
      max_tokens: 300,
      temperature: 0.8,
    });

    const aiContent = response.choices[0].message.content ?? "";

    await ctx.runMutation(api.messages.add, {
      sessionId: args.sessionId,
      role: "assistant",
      content: aiContent,
    });

    return { role: "assistant", content: aiContent };
  },
});
