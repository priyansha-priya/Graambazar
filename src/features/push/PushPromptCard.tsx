import React, { useState } from 'react';
import { Tz } from '../../components/ui/TzIcon';
import { Button } from '../../components/ui/Button';
import { dismissPushPrompt, promptRecentlyDismissed } from '../../lib/push';
import { usePush } from './usePush';

/**
 * A small "turn on notifications" card for a moment where it helps (an order on its way, the
 * Partner's live orders). Shown only when the browser hasn't been asked yet and the card wasn't
 * dismissed in the last 30 days. Permission is asked only on the tap.
 */
export const PushPromptCard: React.FC<{ title: string; body: string; className?: string }> = ({ title, body, className = '' }) => {
  const { state, busy, error, turnOn } = usePush();
  const [hidden, setHidden] = useState(promptRecentlyDismissed);

  // Kept open on an error: permission may already be granted while saving the token failed.
  if (hidden || (state !== 'ask' && !error)) return null;

  return (
    <section
      className={`flex items-start gap-3 rounded-2xl border border-brand-soft-line bg-brand-soft p-4 shadow-xs ${className}`}
      aria-label="Notifications"
    >
      <Tz.Notifications className="mt-0.5 h-5 w-5 shrink-0 text-brand-ink" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{body}</p>
        {error && <p className="mt-2 text-xs text-error-ink" role="alert">{error}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="primary" disabled={busy} onClick={() => void turnOn()}>
            {busy ? 'Turning on…' : 'Turn on'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              dismissPushPrompt();
              setHidden(true);
            }}
          >
            Not now
          </Button>
        </div>
      </div>
    </section>
  );
};
