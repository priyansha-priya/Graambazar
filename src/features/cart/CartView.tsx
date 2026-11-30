import React, { useEffect, useState } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useLocation } from '../../contexts/LocationContext';
import { QuickQuote } from '../../types/quick';
import { requestQuickQuote } from '../checkout/quickCheckoutApi';
import { formatINR } from '../../utils/currency';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, Loader2, Minus, Plus, Trash2 } from 'lucide-react';

export interface CartViewProps {
  onBackToShopping: () => void;
  onProceedToCheckout: () => void;
  onChooseLocation: () => void;
}

export const CartView: React.FC<CartViewProps> = ({ onBackToShopping, onProceedToCheckout, onChooseLocation }) => {
  const { quickItems: items, quickStore, updateQuickQuantity, removeQuickItem, clearCart } = useCart();
  const { location } = useLocation();
  const [quote, setQuote] = useState<QuickQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!location || !items.length) { setQuote(null); return; }
    let active = true;
    setLoading(true); setError('');
    void requestQuickQuote(location, items).then((next) => { if (active) setQuote(next); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to quote your cart.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [location, items, refreshKey]);

  const storeChanged = Boolean(quote?.store && quickStore && quote.store.id !== quickStore.id);
  const canCheckout = Boolean(quote?.serviceable && quote.canCheckout && !loading);
  const changeQuantity = (productId: string, quantity: number) => updateQuickQuantity(productId, quantity);

  if (!items.length) return <main className="mx-auto max-w-xl p-6 text-center"><h1 className="text-xl font-bold">Your cart is empty</h1><p className="mt-2 text-sm text-slate-600">Browse the Quick store to add items.</p><Button variant="primary" className="mt-4" onClick={onBackToShopping}>Continue shopping</Button></main>;

  return <main className="mx-auto max-w-4xl px-4 py-6 text-left">
    <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-4 w-4"/>} onClick={onBackToShopping}>Continue shopping</Button>
    <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_340px]">
      <section className="rounded-2xl border bg-white p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-slate-500">Quick store</p><h1 className="text-xl font-bold">{quickStore?.name || quote?.store?.name || 'Your cart'}</h1></div><button onClick={clearCart} className="text-sm text-red-700"><Trash2 className="mr-1 inline h-4 w-4"/>Clear</button></div>
        <div className="mt-4 divide-y">{items.map((item) => {
          const line = quote?.items?.find((quoted) => quoted.productId === item.productId);
          const step = item.quantityRules?.quantityStep || 1;
          return <article key={item.productId} className="flex items-center justify-between gap-3 py-4">
            <div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="text-xs text-slate-500">{item.packSize}{line?.unitPricePaise != null ? ` · ${formatINR(line.unitPricePaise)}` : ''}</p>{line?.issues.map((issue) => <p key={issue} className="mt-1 text-xs text-red-700">{issue.replaceAll('_', ' ')}</p>)}</div>
            <div className="flex shrink-0 items-center gap-2"><button aria-label={`Decrease ${item.name}`} onClick={() => changeQuantity(item.productId, item.quantity - step)} className="rounded border p-2"><Minus className="h-4 w-4"/></button><span className="min-w-8 text-center text-sm">{item.quantity}</span><button aria-label={`Increase ${item.name}`} onClick={() => changeQuantity(item.productId, item.quantity + step)} disabled={Boolean(item.maxQtyPerOrder && item.quantity >= item.maxQtyPerOrder)} className="rounded border p-2 disabled:opacity-40"><Plus className="h-4 w-4"/></button></div>
          </article>;
        })}</div>
      </section>
      <aside className="h-fit rounded-2xl border bg-white p-4 sm:p-5">
        <h2 className="text-lg font-bold">Order summary</h2>
        {!location ? <div className="mt-3"><p className="text-sm text-amber-800">Choose a delivery location to check availability and fees.</p><Button variant="outline" className="mt-3 w-full" onClick={onChooseLocation}>Choose location</Button></div> : loading ? <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin"/>Checking stock and fees…</p> : error ? <div role="alert" className="mt-3 text-sm text-red-700">{error}<button className="ml-2 underline" onClick={() => setRefreshKey((value) => value + 1)}>Retry</button></div> : quote?.serviceable === false ? <p className="mt-3 text-sm text-amber-800">{quote.reason}</p> : quote ? <>
          {storeChanged && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The quote uses {quote.store?.name}. Review and confirm the serving store at checkout.</p>}
          <dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><dt>Items</dt><dd>{formatINR(quote.itemSubtotalPaise || 0)}</dd></div><div className="flex justify-between"><dt>Delivery</dt><dd>{formatINR(quote.fees?.deliveryFeePaise || 0)}</dd></div><div className="flex justify-between"><dt>Handling</dt><dd>{formatINR(quote.fees?.handlingFeePaise || 0)}</dd></div><div className="flex justify-between"><dt>Small cart</dt><dd>{formatINR(quote.fees?.smallCartFeePaise || 0)}</dd></div><div className="flex justify-between"><dt>Packaging</dt><dd>{formatINR(quote.fees?.packagingFeePaise || 0)}</dd></div><div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{formatINR(quote.totalPaise || 0)}</dd></div></dl>
          {quote.nudge && <p className="mt-3 text-sm text-green-800">{quote.nudge}</p>}
          {!quote.canCheckout && <p className="mt-3 text-sm text-red-700">Fix the item availability or quantity issues to continue.</p>}
          <Button variant="primary" className="mt-4 w-full" disabled={!canCheckout} onClick={onProceedToCheckout}>Continue to checkout</Button>
        </> : <p className="mt-3 text-sm text-slate-600">Quote unavailable.</p>}
      </aside>
    </div>
  </main>;
};
