import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bell, LogOut, User } from "lucide-react";

import logoAsset from "@/assets/ck-optivaone-logo.png";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";

export type HeaderProfile = { id: string; name: string | null; email: string | null } | null;

export function AppHeader({
  profile,
  showBack = true,
}: {
  profile: HeaderProfile;
  showBack?: boolean;
}) {
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, message, created_at")
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {showBack && (
            <button
              type="button"
              onClick={() => router.history.back()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary transition-all duration-200 hover:-translate-x-0.5 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}
          <Link to="/dashboard" className="flex min-w-0 items-center gap-2">
            <img
              src={logoAsset}
              alt="C.K. OPTIVAONE logo"
              width={160}
              height={128}
              className="h-9 w-auto object-contain sm:h-11"
            />
            <span className="truncate text-base font-bold tracking-tight text-primary sm:text-lg">
              C.K. OPTIVAONE
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="relative h-10 w-10"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {notifications.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-2">
              <p className="px-2 py-1.5 text-sm font-semibold text-primary">Notifications</p>
              {notifications.length === 0 && (
                <p className="px-2 py-3 text-sm text-muted-foreground">Nothing new right now.</p>
              )}
              {notifications.map((n) => (
                <p
                  key={n.id}
                  className="rounded-md px-2 py-2 text-sm text-foreground hover:bg-muted"
                >
                  {n.message}
                </p>
              ))}
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-10 gap-2">
                <User className="h-4 w-4" />
                <span className="hidden max-w-28 truncate sm:inline">
                  {profile?.name || "Student"}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60 p-2">
              <div className="px-2 py-1.5">
                <p className="truncate text-sm font-semibold text-foreground">
                  {profile?.name || "Student"}
                </p>
                <p className="truncate text-xs text-muted-foreground">{profile?.email || ""}</p>
              </div>
              <Button variant="ghost" className="mt-1 w-full justify-start gap-2" onClick={signOut}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </header>
  );
}

export function useProfile() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("id, name, email")
        .eq("id", auth.user.id)
        .maybeSingle();
      return (
        data ?? {
          id: auth.user.id,
          name: auth.user.email?.split("@")[0] ?? "Student",
          email: auth.user.email ?? null,
        }
      );
    },
  });
}
