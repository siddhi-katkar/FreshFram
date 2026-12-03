import { useState } from 'react';

interface ProduceImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ProduceImage({ src, alt, className = 'w-full h-full object-cover' }: ProduceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className="w-full h-full bg-light-surface-variant flex flex-col items-center justify-center p-4 text-center gap-2"
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-headline-lg text-light-primary" aria-hidden="true">
          eco
        </span>
        <span className="font-body text-label-sm text-light-on-surface-variant line-clamp-2 max-w-[16ch]">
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
