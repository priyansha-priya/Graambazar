import React from 'react';
import { CelebrationScreen } from '../../components/feedback/CelebrationScreen';

/** "Order placed" after checkout; the order page is already open behind it. */
export const OrderSuccessScreen: React.FC<{ orderNumber: string; onDone: () => void }> = ({ orderNumber, onDone }) => (
  <CelebrationScreen
    title="Order placed!"
    detail={
      <>
        Order <span className="font-semibold text-ink tabular-nums">{orderNumber}</span> is on its way to the shop.
      </>
    }
    countdownLabel="Opening your order…"
    actionLabel="Track order"
    onDone={onDone}
  />
);
