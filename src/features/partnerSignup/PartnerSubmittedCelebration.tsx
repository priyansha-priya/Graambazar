import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from '../../components/ui/Button';

interface PartnerSubmittedCelebrationProps {
  businessName: string;
  referenceCode?: string;
  /** Leave for the home page: the button, a tap anywhere, or the timer. */
  onDone: () => void;
}

/** How long the confirmation stays before going home on its own. */
const AUTO_CLOSE_MS = 3200;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/**
 * Full-screen "Registration sent" moment after the partner sends their registration for review:
 * a green circle springs in, a tick draws itself, then the text and the reference fade up. With
 * reduced motion it simply fades in. It goes home by itself after a few seconds.
 */
export const PartnerSubmittedCelebration: React.FC<PartnerSubmittedCelebrationProps> = ({ businessName, referenceCode, onDone }) => {
  const reduce = useReducedMotion();
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    actionsRef.current?.querySelector('button')?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => doneRef.current(), AUTO_CLOSE_MS);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') doneRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const rise = (delay: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } }
      : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay, ease: EASE_OUT } };

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-page/95 backdrop-blur-sm px-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="partner-submitted-title"
      aria-describedby="partner-submitted-text"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onClick={onDone}
    >
      <div className="max-w-sm w-full text-center flex flex-col items-center">
        <motion.div
          className="w-24 h-24 rounded-full bg-success flex items-center justify-center shadow-lg"
          initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { scale: 1, opacity: 1 }}
          transition={reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 260, damping: 18 }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 48 48" className="w-12 h-12" fill="none">
            <motion.path
              d="M13 25 L21 33 L36 16"
              stroke="white"
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={reduce ? { duration: 0 } : { duration: 0.4, delay: 0.3, ease: EASE_OUT }}
            />
          </svg>
        </motion.div>

        <motion.h2 id="partner-submitted-title" className="mt-6 text-lg font-bold text-ink" {...rise(0.55)}>
          Registration sent
        </motion.h2>
        <motion.p id="partner-submitted-text" className="mt-1 text-sm text-ink-muted" {...rise(0.65)}>
          {businessName} is with our team now. We'll let you know once it is checked, usually within 1–2 working days.
        </motion.p>
        {referenceCode && (
          <motion.p className="mt-3 text-xs text-ink-muted" {...rise(0.75)}>
            Your reference <span className="font-mono font-bold text-ink">{referenceCode}</span>
          </motion.p>
        )}
        <motion.div ref={actionsRef} className="mt-6 w-full" {...rise(0.85)}>
          <Button
            fullWidth
            onClick={(event) => {
              event.stopPropagation();
              onDone();
            }}
          >
            Go to home
          </Button>
        </motion.div>
      </div>
    </motion.div>,
    document.body
  );
};
