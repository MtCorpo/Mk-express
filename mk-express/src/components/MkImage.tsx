import { useState } from 'react';

/**
 * Grafika MK Express z awaryjnym placeholderem marki.
 * Gdy zdjęcie z repo nie załaduje się (sieć, cache, zmiana ścieżki),
 * zamiast zepsutej ikony i tekstu alt pokazuje się granatowo-złoty
 * placeholder MK — bez obcych reklam i bez pustych kafelków.
 */
const MK_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0B1220"/>
          <stop offset="1" stop-color="#2C1C11"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#g)"/>
      <text x="400" y="285" text-anchor="middle" font-family="Georgia, serif" font-size="120" font-weight="bold" fill="#E2B45A">MK</text>
      <text x="400" y="345" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" letter-spacing="8" fill="#F6ECDC">EXPRESS</text>
      <text x="400" y="395" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#B49D83">Świeże śniadania · MTC</text>
    </svg>`,
  );

interface MkImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  /** Kadr zdjęcia (object-position), by produkty ze wspólną grafiką kategorii wyglądały inaczej. */
  position?: string;
  draggable?: boolean;
  ariaHidden?: boolean;
}

export function MkImage({
  src,
  alt,
  className,
  loading = 'lazy',
  position,
  draggable,
  ariaHidden,
}: MkImageProps) {
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed ? MK_PLACEHOLDER : src}
      alt={alt}
      loading={loading}
      draggable={draggable}
      aria-hidden={ariaHidden}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={position ? { objectPosition: position } : undefined}
      className={className}
    />
  );
}
