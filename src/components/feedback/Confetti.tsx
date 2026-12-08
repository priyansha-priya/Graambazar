import React, { useEffect, useRef } from 'react';

/** Brand saffron and indigo, success green, a warm pink and sky blue. */
const COLORS = ['#FFB703', '#4F46E5', '#16A34A', '#F472B6', '#38BDF8', '#FB923C'];
const PIECES = 44;
/** Starts as the badge finishes popping, so the burst reads as coming out of it. */
const START_DELAY_MS = 220;

/**
 * A one-time confetti burst from the centre of its parent: pieces fly out fast (strong ease-out),
 * then drift down while turning and fading. Web Animations on transform and opacity only, so it
 * stays on the compositor. Nothing at all with reduced motion.
 */
export const Confetti: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const animations: Animation[] = [];
    for (let i = 0; i < PIECES; i++) {
      const piece = document.createElement('span');
      const strip = i % 3 === 0;
      const size = 6 + Math.random() * 5;
      piece.style.cssText = `position:absolute;left:50%;top:50%;width:${strip ? size * 0.45 : size}px;height:${
        strip ? size * 1.6 : size
      }px;margin:${-size / 2}px 0 0 ${-size / 2}px;background:${COLORS[i % COLORS.length]};border-radius:${
        i % 4 === 1 ? '50%' : '2px'
      };opacity:0;pointer-events:none;`;
      host.appendChild(piece);

      // Evenly round the circle with some jitter; a little bias upwards so it feels like a pop.
      const angle = (i / PIECES) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const distance = 90 + Math.random() * 110;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance - 40;
      const fall = 120 + Math.random() * 160;
      const spin = (Math.random() - 0.5) * 720;
      const duration = 1500 + Math.random() * 700;

      animations.push(
        piece.animate(
          [
            { transform: 'translate(0, 0) rotate(0deg) scale(0.6)', opacity: 1, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
            { transform: `translate(${x}px, ${y}px) rotate(${spin * 0.4}deg) scale(1)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
            { transform: `translate(${x * 1.15}px, ${y + fall}px) rotate(${spin}deg) scale(0.9)`, opacity: 0 },
          ],
          { duration, delay: START_DELAY_MS + Math.random() * 80, fill: 'both' }
        )
      );
    }
    return () => {
      animations.forEach((a) => a.cancel());
      host.replaceChildren();
    };
  }, []);

  return <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0" />;
};
