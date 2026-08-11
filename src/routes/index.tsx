import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, GraduationCap, BookOpen, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import logoAsset from "@/assets/ck-optivaone-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ckOptivaone Login | Student & Faculty Portal" },
      {
        name: "description",
        content:
          "Sign in to ckOptivaone, the college portal for students and faculty to access study materials, discussions and academic tools.",
      },
      { property: "og:title", content: "ckOptivaone Login | Student & Faculty Portal" },
      {
        property: "og:description",
        content: "Secure student and faculty sign-in for the ckOptivaone college portal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

type Screen = "select" | "student" | "faculty";

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <div className="text-center flex flex-col items-center">
      <img
        src={logoAsset}
        alt="C.K. OPTIVAONE logo"
        className="mx-auto mb-4 h-24 w-auto object-contain"
      />
      <h1 className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
        ckOptivaone
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function LoginPage() {
  const [screen, setScreen] = useState<Screen>("select");

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-6">
      <div className="w-full max-w-[460px]">
        {screen === "select" && <SelectScreen onSelect={setScreen} />}
        {screen === "student" && <StudentForm onBack={() => setScreen("select")} />}
        {screen === "faculty" && <FacultyForm onBack={() => setScreen("select")} />}
      </div>
    </main>
  );
}

function SelectScreen({ onSelect }: { onSelect: (s: Screen) => void }) {
  return (
    <section className="animate-in fade-in slide-in-from-bottom-2 duration-300">
      <Brand subtitle="College academic portal — choose how you want to sign in" />

      <div className="mt-10 space-y-4">
        <button
          type="button"
          onClick={() => onSelect("student")}
          className="group flex w-full items-center gap-4 rounded-lg border border-border bg-card p-5 text-left shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold text-primary">Student Login</span>
            <span className="block text-sm text-muted-foreground">
              Access study materials and discussions
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </button>

        <button
          type="button"
          onClick={() => onSelect("faculty")}
          className="group flex w-full items-center gap-4 rounded-lg border border-border bg-card p-5 text-left shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-semibold text-primary">Faculty Login</span>
            <span className="block text-sm text-muted-foreground">
              Upload materials and answer doubts
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
        </button>
      </div>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Use your college-issued credentials to continue.
      </p>
    </section>
  );
}

function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

type Errors = Record<string, string | undefined>;

function useLoginForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const set = (key: keyof T) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((err) => ({ ...err, [key]: undefined }));
  };
  return { values, errors, setErrors, set };
}

const labelClass = "text-sm font-medium text-primary";
const inputClass =
  "mt-1.5 h-11 rounded-md border-input bg-card text-foreground shadow-none focus-visible:ring-2 focus-visible:ring-ring";

function PasswordField({
  value,
  onChange,
  error,
  id,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string | undefined;
  id: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <Label htmlFor={id} className={labelClass}>
        Password
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder="Enter your password"
          aria-invalid={!!error}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <FieldError message={error} />
    </div>
  );
}

function FormShell({
  title,
  subtitle,
  onBack,
  children,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="animate-in fade-in slide-in-from-right-4 duration-300">
      <Brand subtitle={subtitle} />
      <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
        <h2 className="text-lg font-semibold text-primary">{title}</h2>
        {children}
      </div>
      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" /> Back to login options
        </button>
      </div>
    </section>
  );
}

function StudentForm({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, set } = useLoginForm({
    name: "",
    registerNumber: "",
    userId: "",
    password: "",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (mode === "signup" && !values["name"].trim()) next["name"] = "Name is required";
    if (mode === "signup" && !values["registerNumber"].trim())
      next["registerNumber"] = "Register number is required";
    if (!values["userId"].trim()) next["userId"] = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(values["userId"].trim()))
      next["userId"] = "Enter a valid email";
    if (!values["password"]) next["password"] = "Password is required";
    else if (values["password"].length < 6)
      next["password"] = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const email = values["userId"].trim();
    const password = values["password"];
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              name: values["name"].trim(),
              role: "student",
              register_number: values["registerNumber"].trim(),
            },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        toast.success(mode === "signup" ? "Account created" : "Welcome back");
        navigate({ to: "/dashboard" });
      } else {
        toast.success("Check your email to confirm your account, then sign in.");
        setMode("signin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign you in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell
      title={mode === "signin" ? "Student Login" : "Student Sign Up"}
      subtitle={
        mode === "signin" ? "Sign in to your student account" : "Create your student account"
      }
      onBack={onBack}
    >
      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        {mode === "signup" && (
          <>
            <div>
              <Label htmlFor="s-name" className={labelClass}>
                Name
              </Label>
              <Input
                id="s-name"
                value={values["name"]}
                onChange={set("name")}
                placeholder="Full name"
                aria-invalid={!!errors["name"]}
                className={inputClass}
              />
              <FieldError message={errors["name"]} />
            </div>
            <div>
              <Label htmlFor="s-reg" className={labelClass}>
                Register Number
              </Label>
              <Input
                id="s-reg"
                value={values["registerNumber"]}
                onChange={set("registerNumber")}
                placeholder="e.g. 21CS1042"
                aria-invalid={!!errors["registerNumber"]}
                className={inputClass}
              />
              <FieldError message={errors["registerNumber"]} />
            </div>
          </>
        )}
        <div>
          <Label htmlFor="s-uid" className={labelClass}>
            Email
          </Label>
          <Input
            id="s-uid"
            type="email"
            value={values["userId"]}
            onChange={set("userId")}
            placeholder="student@college.edu"
            aria-invalid={!!errors["userId"]}
            className={inputClass}
          />
          <FieldError message={errors["userId"]} />
        </div>
        <PasswordField
          id="s-pass"
          value={values["password"]}
          onChange={set("password")}
          error={errors["password"]}
        />
        <Button type="submit" disabled={busy} className="h-11 w-full text-sm font-semibold">
          {busy ? "Please wait…" : mode === "signin" ? "Login" : "Create account"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setErrors({});
          }}
          className="w-full rounded-md py-1 text-sm font-medium text-primary hover:underline"
        >
          {mode === "signin"
            ? "New student? Create an account"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </FormShell>
  );
}

function FacultyForm({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const { values, errors, setErrors, set } = useLoginForm({
    name: "",
    userId: "",
    password: "",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (mode === "signup" && !values["name"].trim()) next["name"] = "Name is required";
    if (!values["userId"].trim()) next["userId"] = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(values["userId"].trim()))
      next["userId"] = "Enter a valid email";
    if (!values["password"]) next["password"] = "Password is required";
    else if (values["password"].length < 6)
      next["password"] = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const email = values["userId"].trim();
    const password = values["password"];
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { name: values["name"].trim(), role: "faculty" },
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        toast.success(mode === "signup" ? "Account created" : "Welcome back");
        navigate({ to: "/faculty" });
      } else {
        toast.success("Check your email to confirm your account, then sign in.");
        setMode("signin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign you in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell
      title={mode === "signin" ? "Faculty Login" : "Faculty Sign Up"}
      subtitle={
        mode === "signin" ? "Sign in to your faculty account" : "Create your faculty account"
      }
      onBack={onBack}
    >
      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        {mode === "signup" && (
          <div>
            <Label htmlFor="f-name" className={labelClass}>
              Name
            </Label>
            <Input
              id="f-name"
              value={values["name"]}
              onChange={set("name")}
              placeholder="Full name"
              aria-invalid={!!errors["name"]}
              className={inputClass}
            />
            <FieldError message={errors["name"]} />
          </div>
        )}
        <div>
          <Label htmlFor="f-uid" className={labelClass}>
            Email
          </Label>
          <Input
            id="f-uid"
            type="email"
            value={values["userId"]}
            onChange={set("userId")}
            placeholder="faculty@college.edu"
            aria-invalid={!!errors["userId"]}
            className={inputClass}
          />
          <FieldError message={errors["userId"]} />
        </div>
        <PasswordField
          id="f-pass"
          value={values["password"]}
          onChange={set("password")}
          error={errors["password"]}
        />
        <Button type="submit" disabled={busy} className="h-11 w-full text-sm font-semibold">
          {busy ? "Please wait…" : mode === "signin" ? "Login" : "Create account"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setErrors({});
          }}
          className="w-full rounded-md py-1 text-sm font-medium text-primary hover:underline"
        >
          {mode === "signin"
            ? "New faculty member? Create an account"
            : "Already have an account? Sign in"}
        </button>
      </form>
    </FormShell>
  );
}
