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

  const agency =
    user?.role === "broker" ? user.agencySlug ?? undefined : sp.agency;
  const role = user?.role ?? "admin";

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="mb-8">
        <h1 className="text-display-md text-[#1d1d1f]">
          {agency ? "Agency view" : role === "admin" ? "All leads" : "Your agency"}
        </h1>
        <p className="mt-1 text-body-apple text-[#6e6e73]">
          {role === "admin" && !agency
            ? "Use ?agency=slug to filter for one broker on a sales call."
            : `Filtered to agency: ${agency}`}
        </p>
      </div>
      <div className="space-y-8">
        <StatsBar defaultAgency={agency} />
        <LeadsTable defaultAgency={agency} />
        <CalendarView defaultAgency={agency} />
      </div>
    </main>
  );
}