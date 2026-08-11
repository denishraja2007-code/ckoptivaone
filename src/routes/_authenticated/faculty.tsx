import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Boxes,
  CalendarDays,
  Code2,
  Download,
  FileText,
  GraduationCap,
  LogOut,
  MousePointerClick,
  Pencil,
  Plus,
  Presentation,
  Search,
  Send,
  MessageSquare,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { MaterialComments } from "@/components/material-comments";
import { CheckboxGroup } from "@/components/checkbox-selector";

import logoAsset from "@/assets/ck-optivaone-logo.png";
import heroIllustration from "@/assets/hero-education.png";
import chatbotMascot from "@/assets/chatbot-mascot.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { askAi } from "@/lib/ai.functions";

export const Route = createFileRoute("/_authenticated/faculty")({
  head: () => ({
    meta: [
      { title: "Faculty Dashboard | C.K. OPTIVAONE" },
      {
        name: "description",
        content:
          "Upload, update and share PPT, PDF and Word study materials by department, year, semester and subject, with AI doubt clarification.",
      },
      { property: "og:title", content: "Faculty Dashboard | C.K. OPTIVAONE" },
      {
        property: "og:description",
        content: "Smart learning hub for faculty: material management and AI study support.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FacultyDashboard,
});

const YEARS = ["FIRST YEAR", "SECOND YEAR", "THIRD YEAR", "FOURTH YEAR"] as const;

type FileKind = "ppt" | "pdf" | "word";

const KINDS: { kind: FileKind; label: string; blurb: string; accept: string }[] = [
  {
    kind: "ppt",
    label: "PPT",
    blurb: "Upload and access your presentation files.",
    accept: ".ppt,.pptx",
  },
  { kind: "pdf", label: "PDF", blurb: "Upload and access your PDF documents.", accept: ".pdf" },
  {
    kind: "word",
    label: "WORD",
    blurb: "Upload and access your Word documents.",
    accept: ".doc,.docx",
  },
];

type MaterialRow = {
  id: string;
  faculty_id: string;
  file_name: string;
  file_type: FileKind;
  file_path: string;
  file_size: number;
  subject_code: string;
  subject_name: string;
  uploaded_by_name: string;
  created_at: string;
};

type Selection = {
  departmentId: string;
  departmentName: string;
  year: string;
  semester: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
};

const EMPTY: Selection = {
  departmentId: "",
  departmentName: "",
  year: "",
  semester: "",
  subjectId: "",
  subjectCode: "",
  subjectName: "",
};

function formatSize(bytes: number) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function FacultyDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, name, email, role")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      return (
        data ?? {
          id: auth.user.id,
          name: "Faculty",
          email: auth.user.email ?? null,
          role: "faculty",
        }
      );
    },
  });

  const [draft, setDraft] = useState<Selection>(EMPTY);
  const [applied, setApplied] = useState<Selection | null>(null);

  const { data: departments = [] } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("departments").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ["subjects", draft.departmentId],
    enabled: !!draft.departmentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, year, semester, subject_code, subject_name")
        .eq("department_id", draft.departmentId)
        .order("semester");
      if (error) throw error;
      return (data || []).map((s) => {
        let y = s.year;
        if (y === "PRE FINAL YEAR") y = "THIRD YEAR";
        if (y === "FINAL YEAR") y = "FOURTH YEAR";
        return { ...s, year: y };
      });
    },
  });

  const yearSubjects = useMemo(
    () => subjects.filter((s) => !draft.year || s.year === draft.year),
    [subjects, draft.year],
  );
  const semesters = useMemo(
    () => [...new Set(yearSubjects.map((s) => String(s.semester)))].sort(),
    [yearSubjects],
  );
  const semSubjects = useMemo(
    () => yearSubjects.filter((s) => !draft.semester || String(s.semester) === draft.semester),
    [yearSubjects, draft.semester],
  );

  const { data: materials = [], isFetching: loadingMaterials } = useQuery({
    queryKey: ["materials", applied?.subjectId, applied?.departmentId, applied?.semester],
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

  const notify = async (message: string) => {
    if (!profile?.id) return;
    await supabase.from("notifications").insert({ user_id: profile.id, message });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const uploadMutation = useMutation({
    mutationFn: async ({
      file,
      kind,
      replace,
    }: {
      file: File;
      kind: FileKind;
      replace?: MaterialRow;
    }) => {
      if (!applied || !profile) throw new Error("Select a subject first");
      const path = `${profile.id}/${crypto.randomUUID()}-${file.name}`;
      let { error: upErr } = await supabase.storage.from("college-materials").upload(path, file);
      if (upErr) {
        // Fallback to materials bucket if college-materials bucket is not created yet
        const fb = await supabase.storage.from("materials").upload(path, file);
        upErr = fb.error;
      }
      if (upErr) throw upErr;

      if (replace) {
        const { error } = await supabase
          .from("materials")
          .update({ file_name: file.name, file_path: path, file_size: file.size })
          .eq("id", replace.id);
        if (error) throw error;
        await supabase.storage.from("college-materials").remove([replace.file_path]);
        await supabase.storage.from("materials").remove([replace.file_path]);
        return `Updated ${file.name}`;
      }

      const { error } = await supabase.from("materials").insert({
        faculty_id: profile.id,
        department_id: applied.departmentId,
        year: applied.year,
        semester: Number(applied.semester),
        subject_id: applied.subjectId,
        subject_code: applied.subjectCode,
        subject_name: applied.subjectName,
        file_name: file.name,
        file_type: kind,
        file_path: path,
        file_size: file.size,
        uploaded_by_name: profile.name || "Faculty",
      });
      if (error) throw error;
      return `Uploaded ${file.name}`;
    },
    onSuccess: async (message) => {
      toast.success(message);
      await notify(`${message} · ${applied?.subjectCode}`);
      queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (m: MaterialRow) => {
      const { error } = await supabase.from("materials").delete().eq("id", m.id);
      if (error) throw error;
      await supabase.storage.from("college-materials").remove([m.file_path]);
      await supabase.storage.from("materials").remove([m.file_path]);
      return m.file_name;
    },
    onSuccess: async (name) => {
      toast.success(`Deleted ${name}`);
      await notify(`Deleted ${name} · ${applied?.subjectCode}`);
      queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const download = async (m: MaterialRow) => {
    const { data, error } = await supabase.storage
      .from("materials")
      .createSignedUrl(m.file_path, 60, { download: m.file_name });
    if (error || !data) {
      toast.error("Could not prepare that download.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const submit = () => {
    if (!draft.departmentId || !draft.year || !draft.semester || !draft.subjectId) {
      toast.error("Choose department, year, semester and subject first.");
      return;
    }
    setApplied(draft);
    toast.success(`Loaded materials for ${draft.subjectCode}`);
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <TopBar profile={profile ?? null} onSignOut={signOut} />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <section className="grid items-center gap-6 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              Hi {profile?.name || "Faculty"}! 👋
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Welcome to your smart learning hub. Access, upload, share and clarify your study
              materials easily with AI support.
            </p>
          </div>
          <img
            src={heroIllustration}
            alt="Laptop with graduation cap, books and a plant"
            width={1024}
            height={640}
            className="mx-auto w-full max-w-md"
          />
        </section>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Field icon={<Boxes className="h-4 w-4" />} label="Department">
                <Select
                  value={draft.departmentId}
                  onValueChange={(v) =>
                    setDraft({
                      ...EMPTY,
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

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="outline"
              className="h-11 font-semibold"
              onClick={() => {
                setDraft(EMPTY);
                setApplied(null);
              }}
            >
              <MousePointerClick className="h-4 w-4" /> SELECT
            </Button>
            <Button className="h-11 px-8 font-semibold" onClick={submit}>
              <Send className="h-4 w-4" /> SUBMIT
            </Button>
          </div>

          {applied && (
            <p className="mt-4 rounded-lg bg-primary-soft px-4 py-2.5 text-sm text-primary">
              Showing <strong>{applied.departmentName}</strong> · {applied.year} · Semester{" "}
              {applied.semester} · {applied.subjectCode} — {applied.subjectName}
            </p>
          )}
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          {KINDS.map((k) => (
            <MaterialCard
              key={k.kind}
              config={k}
              disabled={!applied}
              busy={loadingMaterials || uploadMutation.isPending}
              items={materials.filter((m) => m.file_type === k.kind)}
              profile={profile ?? null}
              onUpload={(file, replace) =>
                uploadMutation.mutate({ file, kind: k.kind, ...(replace ? { replace } : {}) })
              }
              onDelete={(m) => deleteMutation.mutate(m)}
              onDownload={download}
            />
          ))}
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
      <Label className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function TopBar({
  profile,
  onSignOut,
}: {
  profile: { name: string | null; email: string | null; role: string } | null;
  onSignOut: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, message, is_read, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
  const unread = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    if (!unread) return;
    await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={logoAsset}
            alt="C.K. OPTIVAONE logo"
            width={160}
            height={128}
            className="h-9 w-auto object-contain sm:h-11"
          />
          <span className="truncate text-xl font-bold tracking-tight text-primary sm:text-2xl">
            C.K. OPTIVAONE
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-10 gap-2 px-3">
                <User className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">
                  {profile?.role === "faculty" ? "Faculty" : "Profile"}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64">
              <p className="text-sm font-semibold text-foreground">{profile?.name || "Faculty"}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{profile?.email}</p>
              <p className="mt-2 inline-block rounded bg-primary-soft px-2 py-0.5 text-xs font-medium capitalize text-primary">
                {profile?.role ?? "faculty"}
              </p>
              <Button variant="outline" className="mt-4 w-full" onClick={onSignOut}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </PopoverContent>
          </Popover>

          <Popover onOpenChange={(o) => o && markAllRead()}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="relative h-10 w-10"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4 text-primary" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                    {unread}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0">
              <p className="border-b border-border px-4 py-3 text-sm font-semibold text-foreground">
                Notifications
              </p>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                    No notifications yet.
                  </p>
                )}
                {notifications.map((n) => (
                  <div key={n.id} className="border-b border-border px-4 py-3 last:border-0">
                    <p className="text-sm text-foreground">{n.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </header>
  );
}

const KIND_ICON: Record<FileKind, React.ReactNode> = {
  ppt: <Presentation className="h-7 w-7" />,
  pdf: <FileText className="h-7 w-7" />,
  word: <FileText className="h-7 w-7" />,
};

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

function MaterialCard({
  config,
  items,
  disabled,
  busy,
  profile,
  onUpload,
  onDelete,
  onDownload,
}: {
  config: { kind: FileKind; label: string; blurb: string; accept: string };
  items: MaterialRow[];
  disabled: boolean;
  busy: boolean;
  profile: { id: string; name: string | null; email: string | null; role: string } | null;
  onUpload: (file: File, replace?: MaterialRow) => void;
  onDelete: (m: MaterialRow) => void;
  onDownload: (m: MaterialRow) => void;
}) {
  const insertRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replaceTarget, setReplaceTarget] = useState<MaterialRow | null>(null);
  const [mode, setMode] = useState<null | "delete" | "update" | "download">(null);
  const [activeCommentsMaterialId, setActiveCommentsMaterialId] = useState<string | null>(null);

  const guard = (fn: () => void) => () => {
    if (disabled) {
      toast.error("Submit a subject selection first.");
      return;
    }
    fn();
  };

  return (
    <article
      className={`flex flex-col rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-200 ${KIND_HOVER_BORDER[config.kind]}`}
    >
      <div className="flex items-center gap-4">
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${KIND_COLOR[config.kind]}`}
        >
          {KIND_ICON[config.kind]}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-primary">{config.label}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{config.blurb}</p>
        </div>
      </div>

      <p className="mt-4 text-xs font-medium text-muted-foreground">
        {disabled ? "Select a subject to manage files" : `${items.length} file(s) for this subject`}
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2 border-t border-border pt-4">
        <ActionButton
          icon={<Trash2 className="h-4 w-4" />}
          label="Delete"
          onClick={guard(() => setMode("delete"))}
        />
        <ActionButton
          icon={<Plus className="h-4 w-4" />}
          label="Insert"
          disabled={busy}
          onClick={guard(() => insertRef.current?.click())}
        />
        <ActionButton
          icon={<Pencil className="h-4 w-4" />}
          label="Update"
          onClick={guard(() => setMode("update"))}
        />
        <ActionButton
          icon={<Download className="h-4 w-4" />}
          label="Download"
          onClick={guard(() => setMode("download"))}
        />
      </div>

      <input
        ref={insertRef}
        type="file"
        accept={config.accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onUpload(file);
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        accept={config.accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file && replaceTarget) onUpload(file, replaceTarget);
          setReplaceTarget(null);
          setMode(null);
        }}
      />

      <Dialog open={mode !== null} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="capitalize">
              {mode} {config.label} file
            </DialogTitle>
            <DialogDescription>
              {mode === "delete" && "Remove a file you uploaded for this subject."}
              {mode === "update" && "Replace a file you uploaded with a new version."}
              {mode === "download" && "Download any file shared for this subject."}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {items.length === 0 && (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No {config.label} files yet for this subject.
              </p>
            )}
            {items.map((m) => {
              const owned = m.faculty_id === profile?.id;
              const blocked = mode !== "download" && !owned;
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{m.file_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatSize(m.file_size)} · {m.uploaded_by_name} ·{" "}
                      {new Date(m.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveCommentsMaterialId(m.id)}
                      title="Discussion"
                      aria-label="Discussion"
                    >
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </Button>
                    {mode === "download" && (
                      <Button size="sm" onClick={() => onDownload(m)}>
                        <Download className="h-4 w-4" /> Get
                      </Button>
                    )}
                    {mode === "update" && (
                      <Button
                        size="sm"
                        disabled={blocked}
                        onClick={() => {
                          setReplaceTarget(m);
                          replaceRef.current?.click();
                        }}
                      >
                        <Pencil className="h-4 w-4" /> Replace
                      </Button>
                    )}
                    {mode === "delete" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={blocked}
                        onClick={() => {
                          onDelete(m);
                          setMode(null);
                        }}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={activeCommentsMaterialId !== null}
        onOpenChange={(o) => !o && setActiveCommentsMaterialId(null)}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Discussion & Doubts</DialogTitle>
            <DialogDescription>
              Real-time interconnected comments and questions for this study material.
            </DialogDescription>
          </DialogHeader>
          {activeCommentsMaterialId && (
            <MaterialComments materialId={activeCommentsMaterialId} currentProfile={profile} />
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex flex-col items-center gap-1 rounded-lg border border-border px-1 py-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <span className="text-primary">{icon}</span>
      {label}
    </button>
  );
}

function toContext(s: Selection | null) {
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

  const ask = useMutation({
    mutationFn: async () => {
      const ctx = toContext(selection);
      return askAi({
        data: { question, source: "clarify", ...(ctx ? { context: ctx } : {}) },
      });
    },
    onSuccess: (res) => setAnswer(res.answer),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <h2 className="text-lg font-semibold text-foreground">Clarify Your Doubt</h2>
      <form
        className="mt-3 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim().length < 2) {
            toast.error("Type your question first.");
            return;
          }
          ask.mutate();
        }}
      >
        <div className="relative flex-1">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your question or clarify your doubt..."
            aria-label="Clarify your doubt"
            className="h-12 pr-10"
          />
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        <Button type="submit" disabled={ask.isPending} className="h-12 px-7 font-semibold">
          <Send className="h-4 w-4" /> {ask.isPending ? "Clarifying…" : "Clarify"}
        </Button>
      </form>

      {answer && (
        <div className="mt-4 whitespace-pre-wrap rounded-xl bg-primary-soft p-4 text-sm leading-relaxed text-foreground">
          {answer}
        </div>
      )}
    </section>
  );
}

type ChatMsg = { id: string; role: "user" | "assistant"; content: string };

function ChatbotSection({ selection }: { selection: Selection | null }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  const send = useMutation({
    mutationFn: async (question: string) => {
      const ctx = toContext(selection);
      return askAi({
        data: {
          question,
          source: "chatbot",
          ...(ctx ? { context: ctx } : {}),
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        },
      });
    },
    onSuccess: (res) =>
      setMessages((m) => [
        ...m,
        { id: crypto.randomUUID(), role: "assistant", content: res.answer },
      ]),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="mt-6 rounded-2xl border border-border bg-primary-soft p-5 sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,320px)_1fr] lg:items-center">
        <div className="flex items-center gap-4">
          <img
            src={chatbotMascot}
            alt="Friendly AI chatbot mascot"
            width={512}
            height={512}
            loading="lazy"
            className="h-20 w-20 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-primary">Chatbot AI</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ask any academic doubt, get instant AI assistance and study support.
            </p>
          </div>
        </div>

        <div className="min-w-0">
          {messages.length > 0 && (
            <div className="mb-3 max-h-72 space-y-3 overflow-y-auto rounded-xl bg-card p-4">
              {messages.map((m) => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                  <p
                    className={
                      m.role === "user"
                        ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground"
                        : "max-w-[95%] whitespace-pre-wrap text-sm leading-relaxed text-foreground"
                    }
                  >
                    {m.content}
                  </p>
                </div>
              ))}
              {send.isPending && <p className="text-sm text-muted-foreground">AI is typing…</p>}
            </div>
          )}

          <form
            className="flex items-center gap-2 rounded-xl bg-card p-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = input.trim();
              if (text.length < 2) return;
              setMessages((m) => [...m, { id: crypto.randomUUID(), role: "user", content: text }]);
              setInput("");
              send.mutate(text);
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              aria-label="Ask the AI chatbot"
              className="h-11 border-0 shadow-none focus-visible:ring-0"
            />
            <Button
              type="submit"
              size="icon"
              disabled={send.isPending}
              className="h-11 w-11 shrink-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
