import LogoutButton from "@/components/dashboard/LogoutButton";
import { getSessionUser } from "@/lib/supabase-server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-border bg-white px-5 py-3">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold text-foreground">
            Nxtvision Dashboard
          </span>
          <span className="text-xs text-muted-foreground">Lead inbox · Calendar</span>
          {user && (
            <span className="ml-2 text-xs text-muted-foreground">
              {user.email} ·{" "}
              <span className="font-medium uppercase tracking-wide">
                {user.role}
              </span>
              {user.role === "broker" && user.agencySlug ? ` · ${user.agencySlug}` : ""}
            </span>
          )}
        </div>
        <LogoutButton />
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}