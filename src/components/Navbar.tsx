interface NavbarProps {
  isDarkTheme: boolean;
  onNavigate: (sectionId: string) => void;
  onOpenPreOrder: () => void;
}

const NAV_LINKS = [
  { id: 'hero', label: 'Overview' },
  { id: 'reveal', label: 'Hardware' },
  { id: 'neural-ai', label: 'Neural AI' },
  { id: 'design', label: 'Design' },
  { id: 'studio', label: 'Studio' },
];

export function Navbar({ isDarkTheme, onNavigate, onOpenPreOrder }: NavbarProps) {
  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-500 ${
        isDarkTheme ? 'text-[#F5F4F0]' : 'text-[#111214]'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 md:px-12 h-16 md:h-20 grid grid-cols-3 items-center gap-4">
        {/* Zone 1 (Left): Minimal single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium tracking-wide transition-opacity duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
                isDarkTheme
                  ? 'text-[#F5F4F0]/70 hover:text-[#F5F4F0] focus-visible:outline-[#00F0FF]'
                  : 'text-[#111214]/65 hover:text-[#111214] focus-visible:outline-[#111214]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Mobile spacer to keep AURA PRO strictly centered */}
        <div className="lg:hidden" />

        {/* Zone 2 (Center): Centered AURA PRO Wordmark */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onNavigate('hero')}
            className="text-sm sm:text-base font-bold tracking-[0.26em] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            AURA PRO
          </button>
        </div>

        {/* Zone 3 (Right): PRE-ORDER Pill CTA */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenPreOrder}
            className={`px-5 py-2.5 rounded-full text-[11px] font-semibold tracking-[0.16em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 ${
              isDarkTheme
                ? 'bg-[#F5F4F0] text-[#0B0C0E] hover:bg-[#00F0FF] hover:text-[#0B0C0E] focus-visible:outline-[#00F0FF]'
                : 'bg-[#111214] text-[#F5F4F0] hover:bg-[#27292E] focus-visible:outline-[#111214]'
            }`}
          >
            PRE-ORDER
          </button>
        </div>
      </div>
    </header>
  );
}
