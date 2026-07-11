export default function Footer() {
  return (
    <footer className="bg-[#f5f5f7] px-5 py-12 text-[#333333] md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <Column title="Product">
            <Link href="/">Overview</Link>
            <Link href="/demo/marina-elite-realty">Live demo</Link>
            <Link href="/login">Dashboard</Link>
          </Column>
          <Column title="Agencies">
            <Link href="/demo/marina-elite-realty">Marina Elite Realty</Link>
            <Link href="/demo/downtown-vision-brokers">Downtown Vision</Link>
            <Link href="/demo/hills-homes-dubai">Hills Homes</Link>
          </Column>
          <Column title="Company">
            <Span>Nxtvision Business Solutions</Span>
            <Span>Dubai real estate AI</Span>
          </Column>
          <Column title="Legal">
            <Span>Demo data for illustration</Span>
            <Span>Listings are synthetic</Span>
          </Column>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#e0e0e0] pt-6 text-fine-print text-[#7a7a7a] sm:flex-row">
          <p>Copyright © 2026 Nxtvision. All rights reserved.</p>
          <p>Powered by Nxtvision</p>
        </div>
      </div>
    </footer>
  );
}

function Column({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-caption-strong text-[#1d1d1f]">{title}</h4>
      <div className="flex flex-col gap-1.5 text-body-apple text-[#333333]">
        {children}
      </div>
    </div>
  );
}

function Link({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="hover:text-[#1d1d1f] hover:underline"
      style={{ lineHeight: 2.41 }}
    >
      {children}
    </a>
  );
}

function Span({ children }: { children: React.ReactNode }) {
  return <span style={{ lineHeight: 2.41 }}>{children}</span>;
}

