import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageSquarePlus, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";

import { AppHeader, useProfile } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { askAi } from "@/lib/ai.functions";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant | C.K. OPTIVAONE" },
      {
        name: "description",
        content:
          "Chat with the C.K. OPTIVAONE academic AI assistant: simple explanations, examples, summaries, exam notes and important questions.",
      },
      { property: "og:title", content: "AI Assistant | C.K. OPTIVAONE" },
      {
        property: "og:description",
        content: "Your always-on academic study assistant for college subjects.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

const QUICK_STARTS = [
  "Explain this topic simply",
  "Give me an example",
  "Summarize this topic",
  "Create exam notes",
  "Give me important questions",
];

type Msg = {
  id: number;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  question?: string;
};

/** Render simple formatting: **bold**, numbered lists, bullet lists, line breaks */
function FormattedText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        // Numbered list item: "1. something" or "1) something"
        const numMatch = trimmed.match(/^(\d+)[.)]\s+(.+)/);
        // Bullet item: "- something" or "• something"
        const bulletMatch = !numMatch && trimmed.match(/^[-•]\s+(.+)/);

        let content: React.ReactNode;
        if (numMatch) {
          content = (
            <div className="flex gap-2 py-0.5">
              <span className="shrink-0 font-bold text-primary">{numMatch[1]}.</span>
              <span>{renderInline(numMatch[2]!)}</span>
            </div>
          );
        } else if (bulletMatch) {
          content = (
            <div className="flex gap-2 py-0.5 pl-1">
              <span className="shrink-0 text-primary">•</span>
              <span>{renderInline(bulletMatch[1]!)}</span>
            </div>
          );
        } else if (trimmed === "") {
          content = <div className="h-2" />;
        } else {
          content = <p className="py-0.5">{renderInline(trimmed)}</p>;
        }

        return <div key={i}>{content}</div>;
      })}
    </>
  );
}

/** Render inline **bold** markers */
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function AssistantPage() {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: history = [] } = useQuery({
    queryKey: ["chat-history", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_history")
        .select("id, question, answer, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  // Auto-resize textarea
  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, []);

  useEffect(() => {
    autoResize();
  }, [input, autoResize]);

  const ask = async (text: string) => {
    const q = text.trim();
    if (q.length < 2 || busy) return;
    const prior = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { id: Date.now(), role: "user", content: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await askAi({ data: { question: q, source: "chatbot", history: prior } });
      setMessages((m) => [...m, { id: Date.now() + 1, role: "assistant", content: res.answer }]);
      queryClient.invalidateQueries({ queryKey: ["chat-history"] });
    } catch (err) {
      const msg = (err as Error).message || "Could not reach the AI assistant.";
      setMessages((m) => [
        ...m,
        { id: Date.now() + 1, role: "assistant", content: msg, error: true, question: q },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const retry = (question: string, errorMsgId: number) => {
    // Remove the error message and re-ask
    setMessages((m) => m.filter((msg) => msg.id !== errorMsgId));
    ask(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      ask(input);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader profile={profile ?? null} />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">AI Assistant</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Ask academic doubts and get clear, structured explanations for your subjects.
        </p>

        <div className="mt-6 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* Conversation area first on mobile */}
          <section className="order-1 flex min-h-[60vh] flex-col rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] lg:order-2 lg:min-h-[70vh]">
            <div className="flex-1 space-y-3 overflow-y-auto">
              {messages.length === 0 && (
                <div className="rounded-xl bg-primary-soft p-5">
                  <p className="text-sm font-semibold text-primary">Try a quick start</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {QUICK_STARTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => ask(q)}
                        className="rounded-full border border-border bg-card px-3.5 py-2 text-sm text-primary transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] animate-in fade-in rounded-2xl px-4 py-3 text-sm leading-relaxed duration-300 ${
                      m.role === "user"
                        ? "rounded-br-sm bg-primary text-primary-foreground"
                        : m.error
                          ? "rounded-bl-sm border border-destructive/30 bg-destructive/5 text-destructive"
                          : "rounded-bl-sm bg-muted text-foreground"
                    }`}
                  >
                    {m.role === "assistant" && !m.error ? (
                      <FormattedText text={m.content} />
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}
                    {m.error && m.question && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
                        onClick={() => retry(m.question!, m.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Retry
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                    <span className="ml-1.5 text-xs text-muted-foreground">Thinking…</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="mt-3 flex items-end gap-2 border-t border-border pt-3"
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask me anything… (Shift+Enter for new line)"
                aria-label="Message the AI assistant"
                rows={1}
                className="max-h-[160px] min-h-[44px] flex-1 resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
              <Button
                type="submit"
                size="icon"
                disabled={busy || !input.trim()}
                className="h-11 w-11 shrink-0 rounded-xl"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </section>

          {/* Chat history */}
          <aside className="order-2 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] lg:order-1">
            <Button
              variant="outline"
              className="w-full gap-2 font-semibold"
              onClick={() => setMessages([])}
            >
              <MessageSquarePlus className="h-4 w-4" /> New Chat
            </Button>
            <p className="mt-4 text-sm font-semibold text-primary">Chat history</p>
            <div className="mt-2 max-h-72 space-y-1 overflow-y-auto lg:max-h-[52vh]">
              {history.length === 0 && (
                <p className="px-1 py-2 text-sm text-muted-foreground">No conversations yet.</p>
              )}
              {history.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() =>
                    setMessages([
                      { id: 1, role: "user", content: h.question },
                      { id: 2, role: "assistant", content: h.answer },
                    ])
                  }
                  className="w-full truncate rounded-lg px-2 py-2 text-left text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {h.question}
                </button>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
