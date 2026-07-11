import CalendarView from "@/components/dashboard/CalendarView";
import StatsBar from "@/components/dashboard/StatsBar";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ agency?: string }>;
}) {
  const sp = await searchParams;
  const agency = sp.agency;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-6">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground">
          {agency ? "Agency view" : "All leads"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {agency
            ? `Filtered to agency: ${agency}`
            : "Use ?agency=slug to filter the calendar and leads for one broker."}
        </p>
      </div>
      <div className="space-y-6">
        <StatsBar defaultAgency={agency} />
        <CalendarView defaultAgency={agency} />
      </div>
    </main>
  );
}