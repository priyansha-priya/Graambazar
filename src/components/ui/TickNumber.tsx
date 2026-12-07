import React from 'react';

/**
 * A stepper number that ticks when it changes: the key remounts the span, which replays the
 * short `.qty-tick` animation (off with reduced motion). Keep `aria-live` on the parent.
 */
export const TickNumber: React.FC<{ value: number; children?: React.ReactNode }> = ({ value, children }) => (
  <span key={value} className="qty-tick">
    {children ?? value}
  </span>
);
