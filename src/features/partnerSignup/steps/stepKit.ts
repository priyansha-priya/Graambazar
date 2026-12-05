import { useRef, useState } from 'react';
import { PartnerSignupError, type MyPartnerApplication } from '../partnerSignupApi';

/** What every step form gets from the screen. */
export interface StepProps {
  application: MyPartnerApplication;
  /** The server's updated application after a save: replaces the screen's state. */
  onSaved: (application: MyPartnerApplication) => void;
  /** Signed out, sent for review meanwhile, …: the screen handles it (returns true). */
  onApiError: (error: unknown) => boolean;
}

/**
 * Runs one save at a time and sorts its errors: a 400 with a known `field` goes under that field,
 * anything else is shown above the button.
 */
export function useStepSave<F extends string>({ onSaved, onApiError }: Pick<StepProps, 'onSaved' | 'onApiError'>, fallback: string) {
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<F, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const run = async (task: () => Promise<MyPartnerApplication>, fields: readonly F[] = []): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      onSaved(await task());
      return true;
    } catch (e) {
      if (onApiError(e)) return false;
      if (e instanceof PartnerSignupError && e.field && (fields as readonly string[]).includes(e.field)) {
        setFieldErrors({ [e.field]: e.message } as Partial<Record<F, string>>);
      } else {
        setError(e instanceof Error ? e.message : fallback);
      }
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return { fieldErrors, setFieldErrors, error, setError, saving, run };
}

/** Collapses spaces and trims, like the server does. */
export const clean = (value: string) => value.replace(/\s+/g, ' ').trim();
