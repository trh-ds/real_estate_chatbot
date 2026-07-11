import LogoutButton from "@/components/dashboard/LogoutButton";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-border bg-white px-5 py-3">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-semibold text-foreground">
            Nxtvision Dashboard
          </span>
          <span className="text-xs text-muted-foreground">
            Lead inbox · Calendar
          </span>
        </div>
        <LogoutButton />
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}