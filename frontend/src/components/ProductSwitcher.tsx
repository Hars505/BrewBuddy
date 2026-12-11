interface SwitcherOption {
  id: string;
  label: string;
}

interface ProductSwitcherProps {
  options: SwitcherOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function ProductSwitcher({ options, selectedId, onSelect }: ProductSwitcherProps) {
  return (
    <nav aria-label="Choose cold brew flavour" className="w-full">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#EFE6DA] border border-[#E5D9CA]">
        {options.map((opt) => {
          const active = opt.id === selectedId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              aria-pressed={active}
              className={`min-h-[40px] px-3 py-1.5 rounded-full text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D3B] ${
                active
                  ? "bg-[#1C1410] text-[#FAF6F0]"
                  : "text-[#5C4D43] hover:text-[#1C1410]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
