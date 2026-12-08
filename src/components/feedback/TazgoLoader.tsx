import React, { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import './TazgoLoader.css';

/**
 * The Tazgo animated loader (from the Tazgo loader kit). On its indigo panel for app-wide blocking
 * waits (the first code load and the sign-in check). Inside a page use `inline`: no panel, theme
 * colours, so it sits on the page background at any width.
 */

const DEFAULT_MESSAGES = [
  'Preparing your food...',
  'Getting your essentials ready...',
  'Finding something you love...',
  'Tazgo is on its way...',
];

export interface TazgoLoaderProps {
  size?: number;
  durationMs?: number;
  messages?: string[];
  className?: string;
  showLabel?: boolean;
  /** Inside a page: transparent background and theme text colour instead of the indigo panel. */
  inline?: boolean;
}

export const TazgoLoader: React.FC<TazgoLoaderProps> = ({
  size = 150,
  durationMs = 4800,
  messages,
  className = '',
  showLabel = true,
  inline = false,
}) => {
  const statusMessages = useMemo(() => (messages?.length ? messages : DEFAULT_MESSAGES), [messages]);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    setMessageIndex(0);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const interval = window.setInterval(() => {
      setMessageIndex((current) => (current + 1) % statusMessages.length);
    }, durationMs / statusMessages.length);

    return () => window.clearInterval(interval);
  }, [durationMs, statusMessages]);

  const style = { '--tz-duration': `${durationMs}ms` } as CSSProperties;

  return (
    <div
      className={`tazgo-loader ${inline ? 'tazgo-loader--inline' : ''} ${className}`.replace(/\s+/g, ' ').trim()}
      style={style}
      role="status"
      aria-label={showLabel ? statusMessages[messageIndex] : 'Loading'}
    >
      <div className="tazgo-loader__visual">
        <svg className="tazgo-loader__svg" viewBox="0 0 120 100" width={size} height={size} aria-hidden="true" focusable="false">
          <g className="tz-stage tz-food">
            <path className="tz-icon-fill" d="M29 63C29 43 41 29 60 29s31 14 31 34H29Z" />
            <path className="tz-icon-stroke" d="M20 67h80M49 22c-9-8 4-10-1-18M70 22c-9-8 4-10-1-18" />
          </g>
          <g className="tz-stage tz-basket">
            <path className="tz-icon-fill" d="M23 34h74l-9 43H32l-9-43Z" />
            <path className="tz-icon-stroke" d="m39 34 8-15m34 15-8-15M9 43h13M4 54h16" />
            <path className="tz-icon-detail" d="M43 44v24m17-24v24m17-24v24" />
          </g>
          <g className="tz-stage tz-bag">
            <path className="tz-icon-fill" d="M30 35h60l6 43H24l6-43Z" />
            <path className="tz-icon-stroke" d="M42 35V24c0-19 36-19 36 0v11" />
            <path className="tz-icon-detail" d="M45 52h30" />
          </g>
          <g className="tz-stage tz-arrow">
            <path className="tz-icon-fill" d="M12 39h42V19l54 31-54 31V61H12V39Z" />
            <path className="tz-icon-stroke" d="M5 30h23M2 50h20M5 70h23" />
          </g>
        </svg>
      </div>

      <div className="tazgo-loader__progress" aria-hidden="true">
        <div className="tazgo-loader__progress-fill" />
      </div>

      {showLabel && (
        <div className="tazgo-loader__message" aria-live="polite" aria-atomic="true">
          {statusMessages[messageIndex]}
        </div>
      )}
    </div>
  );
};

/**
 * Full-screen Tazgo loader for the app-wide waits. It fades in after a short delay (CSS only), so a
 * quick warm load shows nothing instead of a flash.
 */
export const FullScreenLoader: React.FC = () => (
  <div className="tazgo-loader-screen">
    <TazgoLoader />
  </div>
);
