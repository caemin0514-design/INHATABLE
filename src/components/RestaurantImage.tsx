import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface RestaurantImageProps {
  src: string | null | undefined;
  alt: string;
  category?: string;
  className?: string;
}

export function RestaurantImage({
  src,
  alt,
  category,
  className = '',
}: RestaurantImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-indigo-100 text-slate-500 ${className}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/85 text-[#4F46E5] shadow-sm">
          <Utensils className="h-5 w-5" />
        </div>
        {category && (
          <span className="mt-2 text-xs font-medium text-slate-600">{category}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
