export function Header() {
  return (
    <header className="flex items-center justify-between border-b border-[#d2c5af] bg-[#fffaf0] px-4 py-3 lg:px-6">
      <div className="flex items-baseline gap-3">
        <h1 className="text-sm font-semibold tracking-tight text-[#251c18]">
          Kataar
        </h1>
        <span className="hidden border-l border-[#d2c5af] pl-3 text-[11px] uppercase tracking-wider text-[#8c6d47] sm:inline">
          Counter workflow
        </span>
      </div>
      <span className="text-[11px] uppercase tracking-wider text-[#8c6d47]">
        Powered by Reactor
      </span>
    </header>
  );
}
