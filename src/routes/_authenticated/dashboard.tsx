import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  BookOpen,
  Boxes,
  CalendarDays,
  Code2,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Loader2,
  MessageSquare,
  Presentation,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { CheckboxGroup } from "@/components/checkbox-selector";

import chatbotMascot from "@/assets/chatbot-mascot.png";
import heroIllustration from "@/assets/hero-education.png";
import { AppHeader, useProfile } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { askAi } from "@/lib/ai.functions";
import {
  EMPTY_SELECTION,
  formatSize,
  openMaterial,
  useAcademics,
  YEARS,
  type MaterialRow,
  type Selection,
} from "@/lib/academics";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Student Dashboard | C.K. OPTIVAONE" },
      {
        name: "description",
        content:
          "Your smart learning hub: search department, year and semester study materials, download PPT, PDF and Word files, and clarify doubts with AI.",
      },
      { property: "og:title", content: "Student Dashboard | C.K. OPTIVAONE" },
      {
        property: "og:description",
        content: "Access, share and clarify your college study materials with AI support.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentDashboard,
});

const KINDS = [
  {
    kind: "ppt" as const,
    label: "PPT",
    blurb: "Upload and access your presentation files.",
    icon: Presentation,
  },
  {
    kind: "pdf" as const,
    label: "PDF",
    blurb: "Upload and access your PDF documents.",
    icon: FileText,
  },
  {
    kind: "word" as const,
    label: "WORD",
    blurb: "Upload and access your Word documents.",
    icon: BookOpen,
  },
];

const KIND_COLOR = {
  ppt: "bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400",
  pdf: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
  word: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
};

const KIND_HOVER_BORDER = {
  ppt: "hover:border-orange-500/30",
  pdf: "hover:border-rose-500/30",
  word: "hover:border-blue-500/30",
};

function StudentDashboard() {
  const { data: profile } = useProfile();
  const [draft, setDraft] = useState<Selection>(EMPTY_SELECTION);
  const [applied, setApplied] = useState<Selection | null>(null);
  const { departments, semesters, semSubjects } = useAcademics(draft);

  const { data: materials = [], isFetching } = useQuery({
    queryKey: ["materials", applied?.subjectCode, applied?.departmentId, applied?.semester],
    enabled: !!applied,
    queryFn: async () => {
      const yearsFilter = [applied!.year];
      if (applied!.year === "THIRD YEAR") yearsFilter.push("PRE FINAL YEAR");
      if (applied!.year === "FOURTH YEAR") yearsFilter.push("FINAL YEAR");

      const { data, error } = await supabase
        .from("materials")
        .select(
          "id, faculty_id, file_name, file_type, file_path, file_size, subject_code, subject_name, uploaded_by_name, created_at",
        )
        .eq("department_id", applied!.departmentId)
        .in("year", yearsFilter)
        .eq("semester", Number(applied!.semester))
        .eq("subject_code", applied!.subjectCode)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as MaterialRow[];
    },
  });

  const search = () => {
    if (!draft.departmentId || !draft.year || !draft.semester || !draft.subjectId) {
      toast.error("Choose department, year, semester and subject first.");
      return;
    }
    setApplied(draft);
  };

  const open = async (m: MaterialRow, mode: "view" | "download") => {
    try {
      await openMaterial(m, mode);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader profile={profile ?? null} showBack={false} />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        {/* Welcome */}
        <section className="grid animate-in fade-in slide-in-from-bottom-4 items-center gap-6 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] duration-500 sm:p-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              Hi {profile?.name || "User"}!
            </h1>
            <p className="mt-3 text-base font-medium text-foreground">
              Welcome to your smart learning hub.
            </p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Access, upload, share and clarify your study materials easily with AI support.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild className="font-semibold">
                <Link to="/materials">Study Materials</Link>
              </Button>
              <Button asChild variant="outline" className="font-semibold">
                <Link to="/assistant">AI Assistant</Link>
              </Button>
            </div>
          </div>
          <img
            src={heroIllustration}
            alt="Laptop with a graduation cap, books and a plant"
            width={1024}
            height={640}
            className="mx-auto w-full max-w-md"
          />
        </section>

        {/* Smart material search */}
        <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Field icon={<Boxes className="h-4 w-4" />} label="Department">
                <Select
                  value={draft.departmentId}
                  onValueChange={(v) =>
                    setDraft({
                      ...EMPTY_SELECTION,
                      departmentId: v,
                      departmentName: departments.find((d) => d.id === v)?.name ?? "",
                    })
                  }
                >
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="Select Dept" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field icon={<CalendarDays className="h-4 w-4" />} label="Year Selection">
              <CheckboxGroup
                options={YEARS as unknown as string[]}
                value={draft.year}
                disabled={!draft.departmentId}
                columns="grid-cols-2 md:grid-cols-4"
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    year: v,
                    semester: "",
                    subjectId: "",
                    subjectCode: "",
                    subjectName: "",
                  })
                }
              />
            </Field>

            <Field icon={<GraduationCap className="h-4 w-4" />} label="Semester Selection">
              <CheckboxGroup
                options={semesters}
                value={draft.semester}
                disabled={!draft.year}
                columns="grid-cols-4 md:grid-cols-8"
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    semester: v,
                    subjectId: "",
                    subjectCode: "",
                    subjectName: "",
                  })
                }
                renderLabel={(s) => `Sem ${s}`}
              />
            </Field>

            {draft.semester && semSubjects.length > 0 && (
              <Field
                icon={<BookOpen className="h-4 w-4" />}
                label="Subject Selection (Code & Name)"
              >
                <CheckboxGroup
                  options={semSubjects.map((s) => s.id)}
                  value={draft.subjectId}
                  columns="grid-cols-1 md:grid-cols-2"
                  onChange={(v) => {
                    const s = semSubjects.find((x) => x.id === v);
                    setDraft({
                      ...draft,
                      subjectId: v,
                      subjectCode: s?.subject_code ?? "",
                      subjectName: s?.subject_name ?? "",
                    });
                  }}
                  renderLabel={(id) => {
                    const s = semSubjects.find((x) => x.id === id);
                    return `${s?.subject_code} — ${s?.subject_name}`;
                  }}
                />
              </Field>
            )}
          </div>

          <div className="mt-5 flex justify-end">
            <Button
              onClick={search}
              className="h-11 gap-2 px-8 font-semibold"
              disabled={isFetching}
            >
              {isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Search
            </Button>
          </div>
        </section>

        {/* File type cards */}
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {KINDS.map(({ kind, label, blurb, icon: Icon }) => {
            const items = materials.filter((m) => m.file_type === kind);
            return (
              <article
                key={kind}
                className={`rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-card)] ${KIND_HOVER_BORDER[kind]}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${KIND_COLOR[kind]}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-primary">{label}</h2>
                    <p className="text-xs text-muted-foreground">{blurb}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-border pt-4">
                  {!applied && (
                    <p className="text-sm text-muted-foreground">Search a subject to see files.</p>
                  )}
                  {applied && items.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No {label} files for this subject yet.
                    </p>
                  )}
                  {items.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg bg-muted/50 p-3 border-l-2 ${
                        kind === "ppt"
                          ? "border-orange-500"
                          : kind === "pdf"
                            ? "border-rose-500"
                            : "border-blue-500"
                      }`}
                    >
                      <p className="truncate text-sm font-medium text-foreground">{m.file_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {m.uploaded_by_name} · {formatSize(m.file_size)}
                      </p>
                      <div className="mt-2 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => open(m, "view")}
                        >
                          <Eye className="h-4 w-4" /> View
                        </Button>
                        <Button size="sm" className="flex-1" onClick={() => open(m, "download")}>
                          <Download className="h-4 w-4" /> Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </section>

        <ClarifySection selection={applied} />
        <ChatbotSection selection={applied} />
      </main>
    </div>
  );
}

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <Label className="flex items-center gap-1.5 text-sm font-semibold text-primary">
        {icon} {label}
      </Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function aiContext(s: Selection | null) {
  if (!s) return undefined;
  return {
    department: s.departmentName,
    year: s.year,
    semester: s.semester,
    subjectCode: s.subjectCode,
    subjectName: s.subjectName,
  };
}

function ClarifySection({ selection }: { selection: Selection | null }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 2) return;
    setBusy(true);
    setAnswer("");
    setError("");
    try {
      const res = await askAi({
        data: { question: q, source: "clarify", context: aiContext(selection) },
      });
      setAnswer(res.answer);
    } catch (err) {
      setError((err as Error).message || "Could not reach the AI assistant.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold text-primary">Clarify Your Doubt</h2>
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Type your question or clarify your doubt..."
          aria-label="Type your question"
          className="h-12 flex-1"
        />
        <Button type="submit" disabled={busy} className="h-12 gap-2 px-8 font-semibold">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{" "}
          Clarify
        </Button>
      </form>
      {busy && <TypingDots className="mt-4" />}
      {error && (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-2 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
            onClick={submit as unknown as () => void}
          >
            <Loader2 className="h-3.5 w-3.5" /> Try Again
          </Button>
        </div>
      )}
      {answer && (
        <p className="mt-4 animate-in fade-in whitespace-pre-wrap rounded-xl bg-primary-soft p-4 text-sm leading-relaxed text-foreground duration-300">
          {answer}
        </p>
      )}
    </section>
  );
}

type ChatMsg = {
  id: number;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  question?: string;
};

function ChatbotSection({ selection }: { selection: Selection | null }) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const ask = async (q: string) => {
    if (q.length < 2 || busy) return;
    const history = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { id: Date.now(), role: "user", content: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await askAi({
        data: { question: q, source: "chatbot", context: aiContext(selection), history },
      });
      setMessages((m) => [...m, { id: Date.now() + 1, role: "assistant", content: res.answer }]);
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

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    ask(input.trim());
  };

  const retry = (question: string, errorId: number) => {
    setMessages((m) => m.filter((msg) => msg.id !== errorId));
    ask(question);
  };

  return (
    <section className="mt-6 rounded-2xl border border-border bg-primary-soft/60 p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="flex items-center gap-4">
          <img
            src={chatbotMascot}
            alt="Friendly AI robot mascot"
            width={256}
            height={256}
            className="h-20 w-20 shrink-0 rounded-full bg-card object-contain"
          />
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg font-bold text-primary">
              <MessageSquare className="h-5 w-5" /> Chatbot AI
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ask any academic doubt, get instant AI assistance and study support.
            </p>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="max-h-72 space-y-3 overflow-y-auto">
            {messages.length === 0 && !busy && (
              <p className="text-sm text-muted-foreground">
                Start the conversation — ask me anything.
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] animate-in fade-in rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed duration-300 ${
                    m.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : m.error
                        ? "rounded-bl-sm border border-destructive/30 bg-destructive/5 text-destructive"
                        : "rounded-bl-sm bg-muted text-foreground"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.error && m.question && (
                    <button
                      type="button"
                      onClick={() => retry(m.question!, m.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded-md border border-destructive/30 px-2 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                    >
                      ↻ Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
            {busy && <TypingDots />}
          </div>

          <form
            onSubmit={send}
            className="mt-3 flex items-center gap-2 border-t border-border pt-3"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              aria-label="Ask me anything"
              className="h-11"
            />
            <Button
              type="submit"
              size="icon"
              disabled={busy}
              className="h-11 w-11 shrink-0"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function TypingDots({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-center gap-1.5 text-sm text-muted-foreground ${className}`}>
      <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
      <span className="ml-1 text-xs">AI is typing…</span>
    </p>
  );
}
