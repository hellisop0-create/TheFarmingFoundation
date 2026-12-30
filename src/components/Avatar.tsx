interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const PALETTES = [
  'bg-[#1A1A1A] text-white',
  'bg-[#E05A47]/15 text-[#B53D2C]',
  'bg-[#EAE5DC] text-[#3A352F]',
  'bg-[#DDE5DE] text-[#2F4536]',
  'bg-[#E2DFEA] text-[#3B3355]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getPalette(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTES.length;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function Avatar({ name, src, size = 'sm' }: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-[#ECEAE4]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} ${getPalette(name)} inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight`}
    >
      {getInitials(name)}
    </span>
  );
}
