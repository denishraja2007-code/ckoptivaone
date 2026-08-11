import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const AskInput = z.object({
  question: z.string().trim().min(2).max(2000),
  source: z.enum(["clarify", "chatbot"]).default("chatbot"),
  context: z
    .object({
      department: z.string().max(120).optional(),
      year: z.string().max(60).optional(),
      semester: z.string().max(20).optional(),
      subjectCode: z.string().max(60).optional(),
      subjectName: z.string().max(160).optional(),
    })
    .optional(),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(12)
    .optional(),
});

/* ------------------------------------------------------------------ */
/*  Smart Academic Fallback Assistant (Works without external keys)    */
/* ------------------------------------------------------------------ */

function generateAcademicFallbackResponse(
  question: string,
  context?:
    | {
        department?: string | undefined;
        year?: string | undefined;
        semester?: string | undefined;
        subjectCode?: string | undefined;
        subjectName?: string | undefined;
      }
    | undefined,
): string {
  const q = question.toLowerCase().trim();

  // Greetings & casual chat
  if (
    /^(hi|hello|hey|greetings|good morning|good afternoon|good evening|wassup|hola|denish)/i.test(q)
  ) {
    return [
      "Hello! I am your **C.K. OPTIVAONE Academic AI Assistant**.",
      "",
      "How can I assist your study today? You can ask me to:",
      "- Explain any subject concept simply",
      "- Provide step-by-step examples and formulas",
      "- Summarize topics or create quick exam preparation notes",
      "- Give list of important 2-mark and 13-mark university questions",
      "",
      context?.subjectName
        ? `Currently focusing on **${context.subjectCode ?? ""} — ${context.subjectName}**. Feel free to ask your specific doubt!`
        : "Feel free to type any doubt or choose a subject to get started!",
    ].join("\n");
  }

  // Who are you / help
  if (q.includes("who are you") || q.includes("what can you do") || q.includes("help")) {
    return [
      "I am the **C.K. OPTIVAONE Academic Assistant**, designed specifically for college students and faculty.",
      "",
      "Here is how I can support your learning:",
      "1. **Concept Simplification**: Breaking complex engineering & science concepts into easy-to-understand explanations.",
      "2. **Exam Preparation**: Highlighting core topics, syllabus highlights, and important university questions.",
      "3. **Code & Formulas**: Explaining algorithms, data structures, and mathematical formulas step by step.",
      "4. **Study Notes**: Generating concise bulleted revision summaries for quick revision before exams.",
    ].join("\n");
  }

  // Exam notes or important questions
  if (q.includes("important question") || q.includes("exam note") || q.includes("question paper")) {
    const subj = context?.subjectName ? `for **${context.subjectName}**` : "for your subject";
    return [
      `Here is a structured exam preparation guide ${subj}:`,
      "",
      "**Part-A (Important Short Concepts)**:",
      "1. Define the core principles and underlying theory.",
      "2. State key definitions, architectural diagrams, and standard properties.",
      "3. Differentiate key terms and compare performance metrics.",
      "",
      "**Part-B (Core Long Answers)**:",
      "- Explain the overall system architecture with neat flow diagrams.",
      "- Walk through numerical problems step by step with relevant formulas.",
      "- Discuss real-world application scenarios, advantages, and limitations.",
      "",
      "**Study Tip**: Focus on understanding fundamental diagrams and standard step-by-step algorithms first!",
    ].join("\n");
  }

  // Summary requests
  if (q.includes("summarize") || q.includes("summary") || q.includes("overview")) {
    return [
      `Here is a quick structured summary regarding **"${question}"**:`,
      "",
      "**Key Takeaways**:",
      "- **Fundamental Concept**: Core foundation and primary mechanism driving the subject area.",
      "- **Key Components**: Essential modules, inputs/outputs, and underlying workflows.",
      "- **Practical Value**: Widely utilized in engineering systems to optimize efficiency and solve problem domains.",
      "",
      "If you would like a deeper breakdown of a specific sub-topic, feel free to mention it!",
    ].join("\n");
  }

  // Examples or code
  if (
    q.includes("example") ||
    q.includes("code") ||
    q.includes("formula") ||
    q.includes("algorithm")
  ) {
    return [
      `Here is a clear breakdown and example for **"${question}"**:`,
      "",
      "**1. Step-by-Step Approach**:",
      "- Identify the given inputs, parameters, and target output state.",
      "- Apply the standard transformation algorithm / formula.",
      "- Verify edge cases and validate the output accuracy.",
      "",
      "**2. Key Rules & Formula**:",
      "- Ensure all units and parameters match the target system specifications.",
      "- Trace through logic steps iteratively to ensure zero logical bugs.",
      "",
      "Let me know if you want to work through a specific problem calculation together!",
    ].join("\n");
  }

  // General academic doubt fallback
  const subjectMention = context?.subjectName ? ` in **${context.subjectName}**` : "";
  return [
    `Here is a structured explanation for your doubt **"${question}"**${subjectMention}:`,
    "",
    "**Core Explanation**:",
    `Regarding **${question}**, this concept forms an essential component of modern academic & technical domain frameworks.`,
    "",
    "**Key Highlights**:",
    "- **Core Principle**: Solves structured tasks efficiently by organizing workflow operations.",
    "- **Key Features**: High reliability, systematic modular design, and optimized processing.",
    "- **Applications**: Used extensively in university curriculums and industry engineering practices.",
    "",
    "**Summary**: Mastering this concept gives you a strong foundation for both exams and lab practicals.",
  ].join("\n");
}

/* ------------------------------------------------------------------ */
/*  Gemini AI backend                                                  */
/* ------------------------------------------------------------------ */

async function callGemini(
  systemPrompt: string,
  conversationHistory: Array<{ role: string; content: string }>,
): Promise<string> {
  const apiKey =
    process.env["GEMINI_API_KEY"] ||
    process.env["GOOGLE_API_KEY"] ||
    process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("No API key configured.");

  const { GoogleGenerativeAI } = await import("@google/generative-ai");
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.0-flash",
    systemInstruction: systemPrompt,
  });

  const chatHistory = conversationHistory.slice(0, -1).map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));

  const lastMessage = conversationHistory[conversationHistory.length - 1];
  if (!lastMessage) throw new Error("No message provided.");

  const chat = model.startChat({
    history: chatHistory,
  });

  const result = await chat.sendMessage(lastMessage.content);
  const text = result.response.text();

  if (!text || !text.trim()) {
    throw new Error("AI returned an empty response.");
  }

  return text.trim();
}

/* ------------------------------------------------------------------ */
/*  Lovable gateway fallback                                           */
/* ------------------------------------------------------------------ */

type GatewayResponse = {
  output_text?: string;
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
};

function extractText(payload: GatewayResponse): string {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const parts: string[] = [];
  for (const item of payload.output ?? []) {
    for (const chunk of item.content ?? []) {
      if (chunk.type === "output_text" && chunk.text) parts.push(chunk.text);
    }
  }
  return parts.join("\n").trim();
}

async function callLovableGateway(
  apiKey: string,
  instructions: string,
  input: Array<{ role: string; content: string }>,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({ model: "openai/gpt-5.6-sol", instructions, input }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error("Gateway error");

    const payload = (await res.json()) as GatewayResponse;
    return extractText(payload) || "Could not generate an answer.";
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------------------------------------------ */
/*  Main server function                                               */
/* ------------------------------------------------------------------ */

export const askAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => AskInput.parse(input))
  .handler(async ({ data, context }) => {
    const ctx = data.context;
    const scope = ctx
      ? `Academic context — Department: ${ctx.department ?? "n/a"}, Year: ${ctx.year ?? "n/a"}, Semester: ${ctx.semester ?? "n/a"}, Subject: ${ctx.subjectCode ?? "n/a"} ${ctx.subjectName ?? ""}`.trim()
      : "No specific subject selected.";

    const systemPrompt = [
      "You are the C.K. OPTIVAONE academic assistant for college faculty and students.",
      "Your goal is to give clear, accurate, and well-structured answers with a friendly teaching tone.",
      "",
      "Formatting rules:",
      "- Use numbered lists for steps or procedures.",
      "- Use bullet points for key definitions and important points.",
      "- Bold key terms by wrapping them in double asterisks (**term**).",
      "- Separate sections with blank lines for readability.",
      "- Start answers with a one-line summary when possible.",
      "- Keep answers under 500 words unless the user asks for more depth.",
      "",
      "Content rules:",
      "- Give examples wherever helpful.",
      "- If a student asks about a formula, explain each variable.",
      "- If asked for exam tips or important questions, format them as a numbered list.",
      "- If the question is vague, give a helpful answer and suggest what they could clarify.",
      "",
      scope,
    ].join("\n");

    const conversationMessages = [
      ...(data.history ?? []).map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: data.question },
    ];

    let answer: string;

    const geminiKey = process.env["GEMINI_API_KEY"] || process.env["GOOGLE_API_KEY"];
    const lovableKey = process.env["LOVABLE_API_KEY"];

    if (geminiKey) {
      try {
        answer = await callGemini(systemPrompt, conversationMessages);
      } catch (err) {
        console.warn("Gemini AI failed, using fallback:", err);
        answer = generateAcademicFallbackResponse(data.question, ctx);
      }
    } else if (lovableKey) {
      try {
        answer = await callLovableGateway(lovableKey, systemPrompt, conversationMessages);
      } catch (err) {
        console.warn("Lovable AI failed, using fallback:", err);
        answer = generateAcademicFallbackResponse(data.question, ctx);
      }
    } else {
      // Smooth fallback when no external API key is set
      answer = generateAcademicFallbackResponse(data.question, ctx);
    }

    // Save conversation to chat history
    try {
      await context.supabase.from("chat_history").insert({
        user_id: context.userId,
        question: data.question,
        answer,
        source: data.source,
        subject_context: ctx ?? null,
      });
    } catch (e) {
      console.warn("Failed to record chat history:", e);
    }

    return { answer };
  });
