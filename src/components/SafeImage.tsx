import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { safeImageUrl } from '../shared/types.ts';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  loading = 'lazy',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = safeImageUrl(src);

  if (!cleanSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF8F5] via-[#E9DED2] to-[#D8C7B4] text-[#4A3028] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 mb-2 text-[#795548]" />
        <span className="font-display font-bold text-sm tracking-wide uppercase">
          {fallbackTitle || 'WAO WOMAN'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
