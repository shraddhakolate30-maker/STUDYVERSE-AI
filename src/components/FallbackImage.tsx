import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface FallbackImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function FallbackImage({ src, alt, className = '' }: FallbackImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#232030] via-[#19191F] to-[#1B2421] ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-7 h-7 text-[#C8B6FF]/70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
