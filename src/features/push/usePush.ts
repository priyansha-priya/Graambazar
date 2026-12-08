import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import {
  browserSupportsPush,
  disablePush,
  enablePush,
  needsHomeScreenInstall,
  notificationPermission,
  pushConfigured,
  pushLanguage,
  pushTurnedOffByUser,
  setPushLanguage,
  type PushLanguage,
} from '../../lib/push';

/**
 * Where this browser stands with push notifications:
 * - `off`: nothing to show (not set up in this build or on the server);
 * - `install`: iPhone / iPad, add Tazgo to the Home Screen first;
 * - `unsupported`: this browser can't do push;
 * - `blocked`: the user blocked notifications in the browser;
 * - `ask`: permission not asked yet;
 * - `on` / `paused`: allowed, and on / turned off in Profile.
 */
export type PushState = 'off' | 'install' | 'unsupported' | 'blocked' | 'ask' | 'on' | 'paused';

export function usePush() {
  const config = useQuery({
    queryKey: queryKeys.pushConfig,
    queryFn: () => apiGet<{ enabled: boolean }>('/api/push/config'),
    enabled: pushConfigured,
    staleTime: Infinity,
  });
  // Bumped after each action so the state below is read again from the browser.
  const [, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  let state: PushState;
  if (!pushConfigured || !config.data?.enabled) state = 'off';
  else if (needsHomeScreenInstall()) state = 'install';
  else if (!browserSupportsPush()) state = 'unsupported';
  else {
    const permission = notificationPermission();
    state = permission === 'denied' ? 'blocked' : permission === 'default' ? 'ask' : pushTurnedOffByUser() ? 'paused' : 'on';
  }

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      setVersion((v) => v + 1);
    }
  }, []);

  const turnOn = useCallback(() => run(enablePush), [run]);
  const turnOff = useCallback(() => run(disablePush), [run]);
  const setLanguage = useCallback((language: PushLanguage) => run(() => setPushLanguage(language)), [run]);

  return { state, busy, error, turnOn, turnOff, language: pushLanguage(), setLanguage };
}
