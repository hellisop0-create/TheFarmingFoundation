import { BookOpen } from 'lucide-react';
import { useState } from 'react';

interface CoverImageProps {
  src?: string;
  alt: string;
  category?: string;
  aspectClass?: string;
  className?: string;
}

export function CoverImage({
  src,
  alt,
  category,
  aspectClass = 'aspect-video',
  className = '',
}: CoverImageProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  if (showFallback) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center bg-gradient-to-br from-[#F1EDE5] via-[#EAE4D9] to-[#E2D9CB] px-6 text-center`}
      >
        <BookOpen className="mb-2 h-7 w-7 text-[#9A9184]" />
        {category && (
          <span className="text-xs font-semibold text-[#6B6256]">{category}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`${aspectClass} ${className} overflow-hidden bg-[#ECEAE4]`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
