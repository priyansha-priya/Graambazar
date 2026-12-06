import React, { useEffect, useRef, useState } from 'react';
import { Check, Edit2, Loader2, MapPin, Navigation, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { addressToLocation, type SavedAddress, useLocation } from '../../contexts/LocationContext';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { AddressForm } from './AddressForm';
import { useApplyLocation } from './useApplyLocation';

/**
 * - `location`: change the delivery location (a pincode, or one of the saved addresses).
 * - `checkout`: a delivery order needs a full saved address; choose one or add one.
 * - `signin`: the account has several addresses and no default; choose one or check a pincode.
 */
export type AddressPickerPurpose = 'location' | 'checkout' | 'signin';

const COPY: Record<AddressPickerPurpose, { title: string; description: string }> = {
  location: { title: 'Choose delivery location', description: 'Enter a pincode to see what delivers there, or pick a saved address.' },
  checkout: { title: 'Choose a delivery address', description: 'Your order is delivered to a full address. Choose one or add a new one.' },
  signin: { title: 'Where should we deliver?', description: 'Choose one of your addresses. It will be selected every time you sign in.' },
};

const PINCODE = /^[1-9][0-9]{5}$/;

export interface AddressPickerModalProps {
  isOpen: boolean;
  purpose: AddressPickerPurpose;
  onClose: () => void;
}

export const AddressPickerModal: React.FC<AddressPickerModalProps> = ({ isOpen, purpose, onClose }) => {
  const { authUser } = useAuth();
  const {
    location, savedAddresses, addressesLoading, addressError, syncAddresses,
    setDefaultAddress, deleteAddress, needsAddressChoice, dismissAddressChoice, locateMe,
  } = useLocation();
  const { applyLocation, checking, message, setMessage } = useApplyLocation();
  const [view, setView] = useState<{ mode: 'list' } | { mode: 'form'; address?: SavedAddress }>({ mode: 'list' });
  const [pincode, setPincode] = useState('');
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  // Each locate gets a number; closing the picker or a newer locate makes an older answer stale.
  const locateRequest = useRef(0);

  const signedIn = Boolean(authUser);
  const showPincode = purpose !== 'checkout';
  // While anything is saving or checking, the modal cannot be closed half-way.
  const busy = checking || workingId !== null || formBusy || locating;
  // Finding the position can wait on the browser's permission prompt, so it never blocks closing.
  const closeBlocked = checking || workingId !== null || formBusy;

  useEffect(() => {
    if (!isOpen) {
      locateRequest.current += 1;
      setLocating(false);
      return;
    }
    setView(signedIn && purpose === 'checkout' && savedAddresses.length === 0 ? { mode: 'form' } : { mode: 'list' });
    setPincode(location?.savedAddressId ? '' : location?.pincode ?? '');
    setMessage('');
    // Addresses may have changed on another device or tab; the selection is not touched.
    if (signedIn) void syncAddresses().catch(() => undefined);
    // Only when the modal opens: later list changes must not reset what the customer is doing.
  }, [isOpen]);

  const close = () => {
    // Closing any picker answers a pending sign-in prompt, so it does not reopen later.
    if (needsAddressChoice) dismissAddressChoice();
    onClose();
  };

  /** Selects a saved address (after the cart check) and makes it the default for next time. */
  const chooseAddress = async (address: SavedAddress) => {
    setWorkingId(address.id);
    try {
      if (!(await applyLocation(addressToLocation(address)))) return;
      if (!address.isDefault) {
        try {
          await setDefaultAddress(address.id);
        } catch {
          // The address is in use either way; only remembering it for next time failed.
        }
      }
      dismissAddressChoice();
      onClose();
    } finally {
      setWorkingId(null);
    }
  };

  const checkPincode = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = pincode.trim();
    if (!PINCODE.test(value)) {
      setMessage('Enter a valid 6-digit pincode.');
      return;
    }
    if (await applyLocation({ pincode: value })) {
      dismissAddressChoice();
      onClose();
    }
  };

  /** The browser position → pincode, city and state, then the same checks as a typed pincode. */
  const useCurrentLocation = async () => {
    const request = (locateRequest.current += 1);
    setLocating(true);
    setMessage('');
    try {
      const place = await locateMe();
      if (request !== locateRequest.current) return;
      setLocating(false);
      setPincode(place.pincode);
      const applied = await applyLocation({
        pincode: place.pincode,
        city: place.city || undefined,
        state: place.state || undefined,
        latitude: place.latitude,
        longitude: place.longitude,
      });
      if (applied) {
        dismissAddressChoice();
        onClose();
      }
    } catch (error) {
      if (request !== locateRequest.current) return;
      const text = error instanceof Error ? error.message : 'Could not find your location.';
      setMessage(/pincode/i.test(text) ? text : `${text} Enter your pincode instead.`);
    } finally {
      if (request === locateRequest.current) setLocating(false);
    }
  };

  const removeAddress = async (address: SavedAddress) => {
    if (!window.confirm(`Delete the ${address.addressLabel.toLowerCase()} address "${address.addressLine}"?`)) return;
    setWorkingId(address.id);
    try {
      await deleteAddress(address.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete the address.');
    } finally {
      setWorkingId(null);
    }
  };

  const copy = COPY[purpose];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (closeBlocked) return;
        locateRequest.current += 1;
        setLocating(false);
        close();
      }}
      title={view.mode === 'form' ? (view.address ? 'Edit address' : 'Add a delivery address') : copy.title}
      description={view.mode === 'form' ? 'Used for delivery and shared only with the shop delivering your order.' : copy.description}
      size="lg"
      mobileSheet
    >
      {view.mode === 'form' ? (
        <AddressForm
          address={view.address}
          defaultPincode={view.address ? undefined : (location?.pincode ?? pincode) || undefined}
          onCancel={() => setView({ mode: 'list' })}
          onBusyChange={setFormBusy}
          onSaved={(saved) => {
            const edited = view.address;
            setView({ mode: 'list' });
            if (!isOpen) return;
            // A new address is used right away (and becomes the default). An edited one stays as
            // chosen; if it was the selected address and moved to another pincode, the new pincode
            // goes through the cart check like any other location change.
            if (!edited) void chooseAddress(saved);
            else if (edited.id === location?.savedAddressId && edited.pincode !== saved.pincode) {
              void applyLocation(addressToLocation(saved));
            }
          }}
        />
      ) : (
        <div className="space-y-5 text-sm text-ink">
          {showPincode && (
            <form onSubmit={(event) => void checkPincode(event)} className="space-y-2">
              {/* The quickest way first: one tap, no typing. */}
              <Button
                type="button"
                variant="outline"
                fullWidth
                onClick={() => void useCurrentLocation()}
                disabled={busy}
                leftIcon={locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              >
                {locating ? 'Finding your location…' : 'Use my current location'}
              </Button>
              <p className="flex items-center gap-3 py-1 text-xs font-semibold text-ink-subtle" aria-hidden="true">
                <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
              </p>
              <label htmlFor="picker-pincode" className="block font-semibold">
                {purpose === 'signin' ? 'Or check another pincode' : 'Deliver to a pincode'}
              </label>
              <div className="flex gap-2">
                <input
                  id="picker-pincode"
                  value={pincode}
                  onChange={(event) => setPincode(event.target.value.replace(/[^0-9]/g, ''))}
                  disabled={locating}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit pincode"
                  autoComplete="postal-code"
                  className="min-w-0 flex-1 h-11 rounded-xl border border-line bg-page px-3 text-sm placeholder-ink-subtle focus:outline-none focus:border-brand"
                />
                <Button type="submit" variant="primary" disabled={busy}>
                  {checking && workingId === null && !locating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check'}
                </Button>
              </div>
              {signedIn && (
                <p className="text-xs text-ink-muted">You will be asked for a full address when you check out.</p>
              )}
            </form>
          )}

          {signedIn ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Saved addresses</h3>
                <Button variant="ghost" size="sm" onClick={() => setView({ mode: 'form' })} disabled={busy} leftIcon={<Plus className="w-4 h-4" />}>
                  Add new
                </Button>
              </div>
              {addressesLoading ? (
                <p className="text-ink-muted flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading addresses…</p>
              ) : addressError ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-error-soft border border-error-line px-3 py-2">
                  <p className="text-error-ink text-xs">{addressError}</p>
                  <Button variant="ghost" size="sm" onClick={() => void syncAddresses().catch(() => undefined)}>Retry</Button>
                </div>
              ) : savedAddresses.length === 0 ? (
                <p className="text-ink-muted">No saved addresses yet.</p>
              ) : (
                <ul className="space-y-2">
                  {savedAddresses.map((address) => {
                    const selected = location?.savedAddressId === address.id;
                    const otherPincode = purpose === 'checkout' && location?.pincode && location.pincode !== address.pincode;
                    return (
                      <li
                        key={address.id}
                        className={`rounded-xl border p-3 transition-colors duration-[var(--tz-dur-fast)] ${
                          selected ? 'border-brand bg-brand-soft' : 'border-line bg-card hover:border-brand/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void chooseAddress(address)}
                          disabled={busy}
                          className="min-h-11 w-full text-left cursor-pointer disabled:cursor-default"
                          aria-pressed={selected}
                        >
                          <span className="flex items-center gap-2 font-semibold">
                            <MapPin className="w-4 h-4 text-brand-ink shrink-0" />
                            {address.addressLabel}
                            {address.isDefault && <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-xs font-semibold text-ink-muted">Default</span>}
                            {selected && <Check className="w-4 h-4 text-brand-ink ml-auto" aria-label="Selected" />}
                            {workingId === address.id && <Loader2 className="w-4 h-4 animate-spin ml-auto" />}
                          </span>
                          <span className="block mt-1 text-ink">
                            {address.recipientName} · +91 {address.recipientPhone}
                          </span>
                          <span className="block text-xs text-ink-muted">
                            {[address.addressLine, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(', ')}
                          </span>
                          {otherPincode && (
                            <span className="block mt-1 text-xs text-warning-ink">
                              Pincode {address.pincode}: your cart will be checked again for this pincode.
                            </span>
                          )}
                        </button>
                        <div className="mt-2 flex gap-1 border-t border-line pt-2">
                          <Button variant="ghost" size="sm" onClick={() => setView({ mode: 'form', address })} disabled={busy} leftIcon={<Edit2 className="w-3.5 h-3.5" />}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => void removeAddress(address)} disabled={busy} leftIcon={<Trash2 className="w-3.5 h-3.5" />}>
                            Delete
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ) : (
            <p className="text-xs text-ink-muted">Sign in to save addresses and use them at checkout.</p>
          )}

          {/* Always mounted so screen readers announce new messages. */}
          <p role="status" className={message ? 'text-sm text-ink' : 'sr-only'}>
            {message}
          </p>
        </div>
      )}
    </Modal>
  );
};
