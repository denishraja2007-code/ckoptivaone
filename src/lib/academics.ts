import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const YEARS = ["FIRST YEAR", "SECOND YEAR", "THIRD YEAR", "FOURTH YEAR"] as const;

export type Selection = {
  departmentId: string;
  departmentName: string;
  year: string;
  semester: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
};

export const EMPTY_SELECTION: Selection = {
  departmentId: "",
  departmentName: "",
  year: "",
  semester: "",
  subjectId: "",
  subjectCode: "",
  subjectName: "",
};

export type MaterialRow = {
  id: string;
  faculty_id: string;
  file_name: string;
  file_type: "ppt" | "pdf" | "word";
  file_path: string;
  file_size: number;
  subject_code: string;
  subject_name: string;
  uploaded_by_name: string;
  created_at: string;
};

/** Departments + subjects for the cascading Dept > Year > Sem > Code > Name pickers. */
export function useAcademics(draft: Selection) {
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

  return { departments, semesters, semSubjects };
}

export function formatSize(bytes: number) {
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

export async function openMaterial(m: MaterialRow, mode: "view" | "download") {
  // Try college-materials bucket first, then materials bucket
  let res = await supabase.storage
    .from("college-materials")
    .createSignedUrl(m.file_path, 60, mode === "download" ? { download: m.file_name } : undefined);

  if (res.error || !res.data) {
    res = await supabase.storage
      .from("materials")
      .createSignedUrl(
        m.file_path,
        60,
        mode === "download" ? { download: m.file_name } : undefined,
      );
  }

  if (res.error || !res.data) throw new Error("Could not open that file.");
  window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
}
