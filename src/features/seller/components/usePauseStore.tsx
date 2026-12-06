import React, { useEffect, useState } from 'react';
import { useSellerOrders } from '../../../contexts/SellerOrdersContext';
import { ConfirmDialog } from '../../../components/feedback/ConfirmDialog';

/**
 * One pause / resume flow for every control (sidebar, dashboard, phone bar). Resuming happens at
 * once; pausing asks first, because a stray tap would stop all orders. A failed pause shows inside
 * the dialog; a failed resume comes back as `error`, which clears on the next try, on a store
 * switch, or after a few seconds. `pausing` is shared, so no control acts while a request runs.
 */
export function usePauseStore() {
  const { store, setPaused, pausing } = useSellerOrders();
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<{ storeId: string; message: string } | null>(null);

  const message = failure && store && failure.storeId === store.id ? failure.message : '';

  useEffect(() => {
    if (!failure || confirming) return;
    const timer = window.setTimeout(() => setFailure(null), 6000);
    return () => window.clearTimeout(timer);
  }, [failure, confirming]);

  const run = async (paused: boolean) => {
    if (!store) return;
    setFailure(null);
    try {
      await setPaused(paused);
      setConfirming(false);
    } catch (err) {
      setFailure({ storeId: store.id, message: err instanceof Error ? err.message : 'Unable to change the store status.' });
    }
  };

  const toggle = () => {
    if (!store || pausing) return;
    if (store.isPaused) {
      void run(false);
    } else {
      setFailure(null);
      setConfirming(true);
    }
  };

  const dialog = (
    <ConfirmDialog
      isOpen={confirming && Boolean(store)}
      onClose={() => {
        if (pausing) return;
        setConfirming(false);
        setFailure(null);
      }}
      onConfirm={() => void run(true)}
      title="Pause your store?"
      message="Customers can't order from your store until you resume it. Orders you already have stay in Live Orders."
      confirmText="Pause store"
      cancelText="Keep open"
      isDestructive
      isLoading={pausing}
      error={message || undefined}
    />
  );

  return { store, pausing, toggle, error: confirming ? '' : message, dialog } as const;
}
