import Link from "next/link";

export default function NavBar({
  title = "Nxtvision",
  right,
}: {
  title?: string;
  right?: React.ReactNode;
}) {
  return (
    <>
      <nav className="fixed inset-x-0 top-0 z-50 flex h-11 items-center justify-between bg-[#000000] px-5 text-white md:px-8">
        <Link
          href="/"
          className="text-sm font-semibold tracking-tight text-white hover:opacity-80"
        >
          {title}
        </Link>
        <div className="flex items-center gap-5 text-xs font-normal tracking-[-0.12px]">
          <Link href="/" className="hidden text-white/90 hover:text-white sm:inline">
            Demo
          </Link>
          <Link href="/login" className="text-white/90 hover:text-white">
            Dashboard
          </Link>
          {right}
        </div>
      </nav>
      <div className="h-11" />
    </>
  );
}

export function SubNav({
  label,
  cta,
}: {
  label: string;
  cta?: { label: string; href: string };
}) {
  return (
    <div className="frosted-bar sticky top-11 z-40 flex h-[52px] items-center justify-between border-b border-black/5 px-5 md:px-8">
      <span className="text-tagline text-[#1d1d1f]">{label}</span>
      {cta ? (
        <a
          href={cta.href}
          className="btn-pill-primary py-2 px-4 text-sm"
        >
          {cta.label}
        </a>
      ) : null}
    </div>
  );
}