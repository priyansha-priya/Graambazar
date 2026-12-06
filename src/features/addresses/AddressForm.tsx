import React, { useRef, useState } from 'react';
import { Loader2, MapPin, Navigation } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { type AddressInput, type SavedAddress, useLocation } from '../../contexts/LocationContext';
import { Button } from '../../components/ui/Button';

const PINCODE = /^[1-9][0-9]{5}$/;
const PHONE = /^[6-9][0-9]{9}$/;
const LABELS: SavedAddress['addressLabel'][] = ['Home', 'Work', 'Other'];

export interface AddressFormProps {
  /** The address being edited; a new address when omitted. */
  address?: SavedAddress;
  /** Prefills the pincode of a new address (e.g. the pincode being browsed). */
  defaultPincode?: string;
  onSaved: (address: SavedAddress) => void;
  onCancel: () => void;
  /** Told while the address is being saved, so the surrounding modal can stay open. */
  onBusyChange?: (busy: boolean) => void;
}

const inputClass =
  'mt-1 w-full h-11 rounded-xl border border-line bg-page px-3 text-sm text-ink placeholder-ink-subtle focus:outline-none focus:border-brand';

/** Add or edit one full delivery address (POST / PATCH /api/addresses). */
export const AddressForm: React.FC<AddressFormProps> = ({ address, defaultPincode, onSaved, onCancel, onBusyChange }) => {
  const { authUser, dbProfile } = useAuth();
  const { saveAddress, updateAddress, getCurrentCoordinates, lookupPlace } = useLocation();
  // Phone-only sign-ins carry the phone number as their display name: prefill only a real name.
  const profileName = [dbProfile?.displayName, authUser?.displayName].find((name) => name && !/^\+?[0-9 ]+$/.test(name)) ?? '';
  const [form, setForm] = useState({
    addressLabel: address?.addressLabel ?? ('Home' as SavedAddress['addressLabel']),
    recipientName: address?.recipientName ?? profileName,
    recipientPhone: address?.recipientPhone ?? authUser?.phoneNumber?.replace(/^\+91/, '') ?? '',
    addressLine: address?.addressLine ?? '',
    landmark: address?.landmark ?? '',
    city: address?.city ?? '',
    state: address?.state ?? '',
    pincode: address?.pincode ?? defaultPincode ?? '',
  });
  const [coordinates, setCoordinates] = useState<{ latitude?: number; longitude?: number }>({
    latitude: address?.latitude ?? undefined,
    longitude: address?.longitude ?? undefined,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsNote, setGpsNote] = useState('');
  const formRef = useRef(form);
  formRef.current = form;

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const useGps = async () => {
    setLocating(true);
    setError('');
    setGpsNote('');
    try {
      const point = await getCurrentCoordinates();
      setCoordinates(point);
      // Fill pincode, city and state from the position, but never over what the customer typed.
      try {
        const place = await lookupPlace(point.latitude as number, point.longitude as number);
        // The latest values (the customer may have typed while the position was found).
        const current = formRef.current;
        const filled: string[] = [];
        const next = { ...current };
        if (!current.pincode.trim()) { next.pincode = place.pincode; filled.push(place.pincode); }
        if (!current.city.trim() && place.city) { next.city = place.city; filled.push(place.city); }
        if (!current.state.trim() && place.state) { next.state = place.state; filled.push(place.state); }
        // Re-check each field when applying, so nothing typed in the meantime is replaced.
        if (filled.length > 0) {
          setForm((latest) => ({
            ...latest,
            pincode: latest.pincode.trim() ? latest.pincode : next.pincode,
            city: latest.city.trim() ? latest.city : next.city,
            state: latest.state.trim() ? latest.state : next.state,
          }));
        }
        setGpsNote(
          filled.length > 0
            ? `Filled in ${filled.join(', ')} from your location. Please check them.`
            : place.pincode !== current.pincode.trim()
              ? `Your location looks like pincode ${place.pincode}. Check the pincode you entered.`
              : ''
        );
      } catch (lookupError) {
        setGpsNote(`${lookupError instanceof Error ? lookupError.message : 'Could not find your pincode.'} Your GPS position is still added.`);
      }
    } catch (gpsError) {
      setError(gpsError instanceof Error ? gpsError.message : 'Unable to get your location.');
    } finally {
      setLocating(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input: AddressInput = {
      addressLabel: form.addressLabel,
      recipientName: form.recipientName.trim(),
      recipientPhone: form.recipientPhone.trim(),
      addressLine: form.addressLine.trim(),
      landmark: form.landmark.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      ...(coordinates.latitude !== undefined && coordinates.longitude !== undefined ? coordinates : {}),
    };
    if (!input.recipientName) return setError('Enter the name of the person receiving the order.');
    if (!PHONE.test(input.recipientPhone)) return setError('Enter a valid 10-digit Indian mobile number.');
    if (!input.addressLine) return setError('Enter the house, street or locality.');
    if (!input.city || !input.state) return setError('Enter the city and the state.');
    if (!PINCODE.test(input.pincode)) return setError('Enter a valid 6-digit pincode.');
    setError('');
    setBusy(true);
    onBusyChange?.(true);
    try {
      const saved = address ? await updateAddress(address.id, input) : await saveAddress(input);
      onBusyChange?.(false);
      onSaved(saved);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the address.');
      onBusyChange?.(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3 text-sm text-ink" noValidate>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          fullWidth
          onClick={() => void useGps()}
          disabled={locating || busy}
          leftIcon={locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
        >
          {coordinates.latitude !== undefined ? 'Update from my location' : 'Use my current location'}
        </Button>
        {coordinates.latitude !== undefined && (
          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
            <MapPin className="w-3 h-3 text-brand-ink" /> GPS position added (helps shops that deliver by distance)
          </span>
        )}
      </div>
      <div role="radiogroup" aria-label="Address type" className="flex gap-2">
        {LABELS.map((label) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={form.addressLabel === label}
            onClick={() => setForm((current) => ({ ...current, addressLabel: label }))}
            className={`h-11 px-4 rounded-full border text-sm font-semibold cursor-pointer transition-colors duration-[var(--tz-dur-fast)] ${
              form.addressLabel === label ? 'bg-brand text-on-brand border-brand' : 'bg-card text-ink-muted border-line hover:border-brand'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          Receiver's name
          <input value={form.recipientName} onChange={set('recipientName')} maxLength={100} autoComplete="name" className={inputClass} />
        </label>
        <label className="block">
          Mobile number
          <input
            value={form.recipientPhone}
            onChange={(event) => setForm((current) => ({ ...current, recipientPhone: event.target.value.replace(/[^0-9]/g, '') }))}
            inputMode="numeric"
            maxLength={10}
            autoComplete="tel-national"
            placeholder="10-digit number"
            className={inputClass}
          />
        </label>
      </div>
      <label className="block">
        House, street or locality
        <input value={form.addressLine} onChange={set('addressLine')} maxLength={300} autoComplete="street-address" className={inputClass} />
      </label>
      <label className="block">
        Landmark <span className="text-ink-subtle">(optional)</span>
        <input value={form.landmark} onChange={set('landmark')} maxLength={100} placeholder="Near…" className={inputClass} />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block">
          Pincode
          <input
            value={form.pincode}
            onChange={(event) => setForm((current) => ({ ...current, pincode: event.target.value.replace(/[^0-9]/g, '') }))}
            inputMode="numeric"
            maxLength={6}
            autoComplete="postal-code"
            className={inputClass}
          />
        </label>
        <label className="block">
          City / town
          <input value={form.city} onChange={set('city')} maxLength={100} autoComplete="address-level2" className={inputClass} />
        </label>
        <label className="block">
          State
          <input value={form.state} onChange={set('state')} maxLength={100} autoComplete="address-level1" className={inputClass} />
        </label>
      </div>
      {/* Always mounted so screen readers announce the note. */}
      <p role="status" className={gpsNote ? 'text-xs text-ink-muted' : 'sr-only'}>{gpsNote}</p>
      {error && (
        <p role="alert" className="text-xs text-error-ink bg-error-soft border border-error-line rounded-xl px-3 py-2">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={busy}>
          {address ? 'Save changes' : 'Save address'}
        </Button>
      </div>
    </form>
  );
};
