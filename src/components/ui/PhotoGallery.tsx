import React, { useRef, useState } from 'react';

/**
 * Swipeable product photos (native scroll-snap, so it follows the finger and keeps momentum),
 * with dots showing which photo is in view. A photo that fails to load is left out; renders nothing
 * when there are no photos left.
 */
export const PhotoGallery: React.FC<{ urls: string[]; alt: string; className?: string }> = ({ urls: allUrls, alt, className = '' }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const urls = allUrls.filter((url) => !failed.includes(url));
  if (urls.length === 0) return null;

  const onScroll = () => {
    const el = scroller.current;
    if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div className={className}>
      <div
        ref={scroller}
        onScroll={onScroll}
        aria-label={`${alt} photos`}
        role="group"
        tabIndex={0}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {urls.map((url, i) => (
          <img
            key={url}
            src={url}
            alt={urls.length > 1 ? `${alt}, photo ${i + 1} of ${urls.length}` : alt}
            loading={i === 0 ? 'eager' : 'lazy'}
            draggable={false}
            onError={() => setFailed((list) => [...list, url])}
            className="aspect-square w-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {urls.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
          {urls.map((url, i) => (
            <span key={url} className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${i === index ? 'w-4 bg-ink' : 'w-1.5 bg-ink-subtle'}`} />
          ))}
        </div>
      )}
    </div>
  );
};
