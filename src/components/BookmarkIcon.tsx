import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';

interface BookmarkIconProps {
  url: string;
  icon?: string;
  title: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const GRADIENT_PALETTES = [
  'from-sky-500 to-blue-600',
  'from-indigo-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-violet-500 to-fuchsia-600',
  'from-cyan-500 to-blue-500',
];

function getPaletteForTitle(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % GRADIENT_PALETTES.length;
  return GRADIENT_PALETTES[index];
}

export const BookmarkIcon: React.FC<BookmarkIconProps> = ({
  url,
  icon,
  title,
  className = 'w-full h-full',
  size = 'md',
}) => {
  const [currentSrc, setCurrentSrc] = useState<string>('');
  const [fallbackStep, setFallbackStep] = useState<number>(0);
  const [hasError, setHasError] = useState<boolean>(false);

  // Extract clean hostname and first character for fallback badge
  const hostname = React.useMemo(() => {
    try {
      const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
      return u.hostname;
    } catch {
      return '';
    }
  }, [url]);

  const origin = React.useMemo(() => {
    try {
      const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
      return u.origin;
    } catch {
      return '';
    }
  }, [url]);

  const initialChar = React.useMemo(() => {
    const cleanTitle = (title || hostname || 'W').trim();
    return cleanTitle.charAt(0).toUpperCase();
  }, [title, hostname]);

  const palette = React.useMemo(() => getPaletteForTitle(title || hostname || 'W'), [title, hostname]);

  // Determine source based on step
  useEffect(() => {
    setHasError(false);
    setFallbackStep(0);

    if (icon && icon.trim()) {
      setCurrentSrc(icon.trim());
    } else if (origin) {
      setCurrentSrc(`${origin}/favicon.ico`);
    } else {
      setHasError(true);
    }
  }, [icon, origin, url]);

  const handleImageError = () => {
    if (!hostname) {
      setHasError(true);
      return;
    }

    if (fallbackStep === 0) {
      // Step 1: DuckDuckGo favicon service
      setFallbackStep(1);
      setCurrentSrc(`https://icons.duckduckgo.com/ip3/${hostname}.ico`);
    } else if (fallbackStep === 1) {
      // Step 2: Favicon.im CDN
      setFallbackStep(2);
      setCurrentSrc(`https://favicon.im/${hostname}?larger=true`);
    } else if (fallbackStep === 2) {
      // Step 3: Google gStatic favicons
      setFallbackStep(3);
      setCurrentSrc(`https://www.google.com/s2/favicons?domain=${hostname}&sz=64`);
    } else {
      // All fallback image sources failed, show letter avatar
      setHasError(true);
    }
  };

  if (hasError || !currentSrc) {
    return (
      <div
        className={`w-full h-full rounded-lg bg-gradient-to-br ${palette} text-white flex items-center justify-center font-bold shadow-xs select-none ${className}`}
      >
        <span className={size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-sm' : 'text-xs'}>
          {initialChar}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={title || ''}
      className={`object-contain rounded-sm transition-opacity duration-200 ${className}`}
      onError={handleImageError}
      loading="lazy"
    />
  );
};
