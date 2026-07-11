import LogoutButton from "@/components/dashboard/LogoutButton";
import { getSessionUser } from "@/lib/supabase-server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#f5f5f7]">
      <header className="frosted-bar sticky top-0 z-40 flex h-14 items-center justify-between border-b border-black/5 px-5 md:px-8">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold text-[#1d1d1f]">
            Nxtvision Dashboard
          </span>
          <span className="text-caption-apple text-[#6e6e73]">Lead inbox · Calendar</span>
        </div>
        <div className="flex items-center gap-4">
          {user && (
            <span className="hidden text-caption-apple text-[#6e6e73] sm:inline">
              {user.email} ·{" "}
              <span className="font-medium uppercase tracking-wide text-[#1d1d1f]">
                {user.role}
              </span>
              {user.role === "broker" && user.agencySlug ? ` · ${user.agencySlug}` : ""}
            </span>
          )}
          <LogoutButton />
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}