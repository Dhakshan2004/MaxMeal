import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface MealImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function MealImage({ src, alt, className = 'w-full h-32 object-cover rounded-lg' }: MealImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-emerald-start/15 via-teal-mid/10 to-ocean-blue/15 text-light-primary border border-light-outline-variant/40`}
      >
        <UtensilsCrossed className="w-6 h-6 opacity-75" aria-hidden="true" />
        <span className="text-[11px] font-medium text-light-on-surface-variant px-2 text-center truncate max-w-full">
          {alt}
        </span>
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
