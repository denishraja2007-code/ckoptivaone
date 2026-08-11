import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  Download,
  Eye,
  FileText,
  Loader2,
  MessageSquare,
  Presentation,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { MaterialComments } from "@/components/material-comments";
import { CheckboxGroup } from "@/components/checkbox-selector";

const KIND_COLOR = {
  ppt: "bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 border-orange-500/30",
  pdf: "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 border-rose-500/30",
  word: "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-blue-500/30",
};

const KIND_ICON = {
  ppt: Presentation,
  pdf: FileText,
  word: FileText,
};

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
import {
  EMPTY_SELECTION,
  formatSize,
  openMaterial,
  useAcademics,
  YEARS,
  type MaterialRow,
  type Selection,
} from "@/lib/academics";

export const Route = createFileRoute("/_authenticated/materials")({
  head: () => ({
    meta: [
      { title: "Study Materials | C.K. OPTIVAONE" },
      {
        name: "description",
        content:
          "Browse, upload, view and download PDF, PPT and Word study materials filtered by department, year, semester and subject.",
      },
      { property: "og:title", content: "Study Materials | C.K. OPTIVAONE" },
      {
        property: "og:description",
        content: "All your college study materials in one simple, searchable place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MaterialsPage,
});

const ACCEPT = ".pdf,.ppt,.pptx,.doc,.docx";

function kindOf(name: string): MaterialRow["file_type"] | null {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "pdf";
  if (ext === "ppt" || ext === "pptx") return "ppt";
  if (ext === "doc" || ext === "docx") return "word";
  return null;
}

function MaterialsPage() {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<Selection>(EMPTY_SELECTION);
  const [applied, setApplied] = useState<Selection | null>(null);
  const [term, setTerm] = useState("");
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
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

  const visible = materials.filter((m) => {
    if (!term.trim()) return true;
    const q = term.trim().toLowerCase();
    return (
      m.file_name.toLowerCase().includes(q) ||
      m.subject_code.toLowerCase().includes(q) ||
      m.subject_name.toLowerCase().includes(q) ||
      m.uploaded_by_name.toLowerCase().includes(q)
    );
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!applied || !profile) throw new Error("Search a subject before uploading.");
      const kind = kindOf(file.name);
      if (!kind) throw new Error("Only PDF, PPT, PPTX, DOC and DOCX files are supported.");
      const path = `${profile.id}/${crypto.randomUUID()}-${file.name}`;
      let { error: upErr } = await supabase.storage.from("college-materials").upload(path, file);
      if (upErr) {
        const fb = await supabase.storage.from("materials").upload(path, file);
        upErr = fb.error;
      }
      if (upErr) throw upErr;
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
        uploaded_by_name: profile.name || "Student",
      });
      if (error) throw error;
      return file.name;
    },
    onSuccess: (name) => {
      toast.success(`Uploaded ${name}`);
      queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (m: MaterialRow) => {
      const { error } = await supabase.from("materials").delete().eq("id", m.id);
      if (error) throw error;
      await supabase.storage.from("college-materials").remove([m.file_path]);
      await supabase.storage.from("materials").remove([m.file_path]);
      return m.file_name;
    },
    onSuccess: (name) => {
      toast.success(`Deleted ${name}`);
      queryClient.invalidateQueries({ queryKey: ["materials"] });
    },
    onError: () => toast.error("You can only delete materials you uploaded."),
  });

  const open = async (m: MaterialRow, mode: "view" | "download") => {
    try {
      await openMaterial(m, mode);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const search = () => {
    if (!draft.departmentId || !draft.year || !draft.semester || !draft.subjectId) {
      toast.error("Choose department, year, semester and subject first.");
      return;
    }
    setApplied(draft);
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader profile={profile ?? null} />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
          Study Materials
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Filter by department, year, semester and subject, then view, download or upload files.
        </p>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] sm:p-6">
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label className="text-sm font-semibold text-primary">Department</Label>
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
                  <SelectTrigger className="mt-1.5 h-11 w-full">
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
              </div>
            </div>

            <div>
              <Label className="text-sm font-semibold text-primary mb-1.5 block">
                Year Selection
              </Label>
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
            </div>

            <div>
              <Label className="text-sm font-semibold text-primary mb-1.5 block">
                Semester Selection
              </Label>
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
            </div>

            {draft.semester && semSubjects.length > 0 && (
              <div>
                <Label className="text-sm font-semibold text-primary mb-1.5 block">
                  Subject Selection (Code & Name)
                </Label>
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
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search materials by file name..."
                aria-label="Search materials"
                className="h-11 pl-9"
              />
            </div>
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
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload.mutate(file);
                e.target.value = "";
              }}
            />
            <Button
              variant="outline"
              className="h-11 gap-2 px-6 font-semibold"
              disabled={!applied || upload.isPending}
              onClick={() => fileRef.current?.click()}
            >
              {upload.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Upload material
            </Button>
          </div>
        </section>

        <section className="mt-6 space-y-3">
          {!applied && (
            <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
              Choose your subject above and press Search to see materials.
            </p>
          )}
          {applied && visible.length === 0 && !isFetching && (
            <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No materials found for this subject yet.
            </p>
          )}
          {visible.map((m) => {
            const fileType = m.file_type as "ppt" | "pdf" | "word";
            const colorClass =
              KIND_COLOR[fileType] || "bg-primary-soft text-primary border-primary-soft";
            const Icon = KIND_ICON[fileType] || FileText;
            return (
              <article
                key={m.id}
                className={`rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)] hover:border-current/20`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colorClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        {m.file_name}
                      </h2>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${colorClass}`}
                      >
                        {m.file_type}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {m.subject_code} · {m.subject_name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Uploaded by {m.uploaded_by_name} · {formatSize(m.file_size)} ·{" "}
                      {new Date(m.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className={openComments[m.id] ? "bg-muted text-primary" : ""}
                      onClick={() => setOpenComments((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                    >
                      <MessageSquare className="h-4 w-4" /> Discussion
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => open(m, "view")}>
                      <Eye className="h-4 w-4" /> View
                    </Button>
                    <Button size="sm" onClick={() => open(m, "download")}>
                      <Download className="h-4 w-4" /> Download
                    </Button>
                    {m.faculty_id === profile?.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => remove.mutate(m)}
                        aria-label={`Delete ${m.file_name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
                {openComments[m.id] && (
                  <MaterialComments
                    materialId={m.id}
                    currentProfile={profile ? { ...profile, role: "student" } : null}
                  />
                )}
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
