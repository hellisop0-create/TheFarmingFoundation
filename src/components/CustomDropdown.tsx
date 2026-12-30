import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface DropdownOption {
  value: string;
  label: string;
  description?: string;
}

interface CustomDropdownProps {
  label?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  id?: string;
}

export function CustomDropdown({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
  id,
}: CustomDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const selected = options.find((opt) => opt.value === value);
  const filtered = searchable
    ? options.filter((opt) =>
        opt.label.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : options;

  return (
    <div ref={wrapperRef} className="relative">
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]"
        >
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => !prev);
          setSearch('');
        }}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#ECEAE4] bg-white px-4 py-3 text-left text-sm font-medium text-[#1A1A1A] transition hover:border-[#D6D2C9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A47]"
      >
        <span className={selected ? 'text-[#1A1A1A]' : 'text-[#6B6B6B]'}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#6B6B6B] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="animate-dropdown-in absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[#ECEAE4] bg-white shadow-xl shadow-black/5"
        >
          {searchable && (
            <div className="border-b border-[#ECEAE4] p-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#F9F8F6] px-3 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#6B6B6B]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter options..."
                  aria-label="Filter options"
                  className="w-full bg-transparent text-xs text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none"
                />
              </div>
            </div>
          )}
          <div className="max-h-60 overflow-y-auto py-1.5">
            {filtered.length === 0 ? (
              <p className="px-4 py-3 text-xs text-[#6B6B6B]">No matches found.</p>
            ) : (
              filtered.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition ${
                      isActive
                        ? 'bg-[#E05A47]/8 font-semibold text-[#E05A47]'
                        : 'text-[#1A1A1A] hover:bg-[#F9F8F6]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{opt.label}</span>
                      {opt.description && (
                        <span className="mt-0.5 block text-xs font-normal text-[#6B6B6B]">
                          {opt.description}
                        </span>
                      )}
                    </span>
                    {isActive && <Check className="h-4 w-4 shrink-0 text-[#E05A47]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
