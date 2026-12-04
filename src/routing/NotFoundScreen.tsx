import React from 'react';
import { Compass, Home } from 'lucide-react';
import { Button } from '../components/ui/Button';

export interface NotFoundScreenProps {
  /** Where "Go back home" leads (the portal's start page). */
  homeLabel: string;
  onGoHome: () => void;
}

/** Shown for a URL the app does not know. */
export const NotFoundScreen: React.FC<NotFoundScreenProps> = ({ homeLabel, onGoHome }) => (
  <main className="min-h-screen bg-page text-ink flex items-center justify-center px-4">
    <section
      aria-labelledby="not-found-title"
      className="w-full max-w-md rounded-2xl border border-line bg-card p-6 text-center shadow-xs"
    >
      <Compass className="mx-auto h-9 w-9 text-brand-ink" aria-hidden="true" />
      <h1 id="not-found-title" className="mt-3 text-lg font-bold text-ink">
        Page not found
      </h1>
      <p className="mt-1 text-sm text-ink-muted">This link doesn't lead anywhere on Tazgo. It may be old or mistyped.</p>
      <Button variant="primary" className="mt-5" leftIcon={<Home className="h-4 w-4" />} onClick={onGoHome}>
        {homeLabel}
      </Button>
    </section>
  </main>
);
