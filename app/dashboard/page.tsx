import CalendarView from "@/components/dashboard/CalendarView";
import LeadsTable from "@/components/dashboard/LeadsTable";
import StatsBar from "@/components/dashboard/StatsBar";
import { getSessionUser } from "@/lib/supabase-server";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ agency?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();

  // Brokers are RLS-scoped to their own agency; the URL filter is just a UX
  // override for admins on live calls. Brokers can't read other agencies anyway.
  const agency =
    user?.role === "broker" ? user.agencySlug ?? undefined : sp.agency;
  const role = user?.role ?? "admin";

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-6">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">
          {agency ? "Agency view" : role === "admin" ? "All leads" : "Your agency"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {role === "admin" && !agency
            ? "Use ?agency=slug to filter for one broker on a sales call."
            : `Filtered to agency: ${agency}`}
        </p>
      </div>
      <div className="space-y-6">
        <StatsBar defaultAgency={agency} />
        <LeadsTable defaultAgency={agency} />
        <CalendarView defaultAgency={agency} />
      </div>
    </main>
  );
}