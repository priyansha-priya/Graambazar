import React, { useEffect, useState } from 'react';
import { useLocation, LocationContextValue } from '../../../contexts/LocationContext';
import { useCart } from '../../../contexts/CartContext';
import { useAuth } from '../../../contexts/AuthContext';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { MapPin, Navigation, Loader2 } from 'lucide-react';

export interface VillageSelectorModalProps { isOpen: boolean; onClose: () => void }

export const VillageSelectorModal: React.FC<VillageSelectorModalProps> = ({ isOpen, onClose }) => {
  const { location, savedAddresses, addressesLoading, addressError, refreshAddresses, selectLocation, saveAddress, checkCoverage, getCurrentCoordinates } = useLocation();
  const { carts, clearCart } = useCart();
  const { authUser } = useAuth();
  const [pincode, setPincode] = useState(location?.pincode || '');
  const [addressLine, setAddressLine] = useState(location?.addressLine || '');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState(location?.city || '');
  const [state, setState] = useState(location?.state || '');
  const [recipientName, setRecipientName] = useState(authUser?.displayName || '');
  const [recipientPhone, setRecipientPhone] = useState(authUser?.phoneNumber?.replace(/^\+91/, '') || '');
  const [coordinates, setCoordinates] = useState<Pick<LocationContextValue, 'latitude' | 'longitude'>>({ latitude: location?.latitude, longitude: location?.longitude });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen && authUser) void refreshAddresses();
  }, [isOpen, authUser?.uid, refreshAddresses]);

  useEffect(() => {
    if (!isOpen) return;
    setPincode(location?.pincode || '');
    setAddressLine(location?.addressLine || '');
    setCity(location?.city || '');
    setState(location?.state || '');
    setCoordinates({ latitude: location?.latitude, longitude: location?.longitude });
    setRecipientName(authUser?.displayName || '');
    setRecipientPhone(authUser?.phoneNumber?.replace(/^\+91/, '') || '');
  }, [isOpen, location, authUser?.displayName, authUser?.phoneNumber]);

  const applyLocation = async (next: LocationContextValue) => {
    setBusy(true);
    setMessage('Checking delivery coverage…');
    try {
      const coverage = await checkCoverage(next);
      // Each vertical's cart is checked on its own: only carts whose shop cannot deliver here
      // (pickup carts are kept) need to be cleared.
      const uncovered = Object.values(carts).filter((cart) => {
        if (cart.vertical.kind === 'QUICK') return coverage.quickStoreId !== cart.shop.id;
        if (cart.fulfilmentMode === 'PICKUP') return false;
        return !coverage.sellers?.some((candidate) => candidate.id === cart.shop.id && candidate.delivery?.available);
      });
      if (uncovered.length) {
        const names = uncovered.map((cart) => `${cart.vertical.name} (${cart.shop.name})`).join(', ');
        if (!window.confirm(`These carts cannot be delivered to the new location: ${names}. Clear them and change location?`)) return;
        for (const cart of uncovered) clearCart(cart.vertical.id);
      }
      selectLocation(next);
      setMessage(coverage.serviceable ? 'Delivery coverage checked.' : coverage.reason || 'No delivery coverage found for this location.');
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to check delivery coverage.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!/^[1-9][0-9]{5}$/.test(pincode)) { setMessage('Enter a valid 6-digit pincode.'); return; }
    if (!authUser) {
      await applyLocation({ pincode, addressLine: addressLine.trim() || undefined, city: city.trim() || undefined, state: state.trim() || undefined, ...coordinates });
      return;
    }
    if (!addressLine.trim() || !landmark.trim() || !city.trim() || !state.trim() || !recipientName.trim() || !/^[6-9][0-9]{9}$/.test(recipientPhone)) { setMessage('Enter your name, valid Indian phone, address, landmark, city and state.'); return; }
    setBusy(true);
    try {
      const address = await saveAddress({
        recipientName: recipientName.trim(),
        recipientPhone,
        addressLine: addressLine.trim(), landmark: landmark.trim(), city: city.trim(), state: state.trim(), pincode,
        latitude: coordinates.latitude, longitude: coordinates.longitude, addressLabel: 'Home',
      });
      await applyLocation({ pincode: address.pincode, latitude: address.latitude ?? undefined, longitude: address.longitude ?? undefined, city: address.city, state: address.state, addressLine: address.addressLine, savedAddressId: address.id });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save address.');
    } finally { setBusy(false); }
  };

  const useGps = async () => {
    setBusy(true); setMessage('Getting your current coordinates…');
    try { setCoordinates(await getCurrentCoordinates()); setMessage('Coordinates added. Enter your 6-digit pincode to check coverage.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to get your location.'); }
    finally { setBusy(false); }
  };

  return <Modal isOpen={isOpen} onClose={onClose} title="Choose delivery location" description="Enter your pincode. GPS can add coordinates, but cannot identify your pincode." size="lg" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => void handleSave()} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check and save location'}</Button></>}>
    <div className="space-y-4 text-sm">
      {authUser && <section><h3 className="font-semibold mb-2">Saved addresses</h3>{addressesLoading ? <p>Loading addresses…</p> : addressError ? <p className="text-red-700">{addressError}</p> : savedAddresses.length ? <div className="space-y-2">{savedAddresses.map((address) => <button key={address.id} type="button" onClick={() => void applyLocation({ pincode: address.pincode, latitude: address.latitude ?? undefined, longitude: address.longitude ?? undefined, city: address.city, state: address.state, addressLine: address.addressLine, savedAddressId: address.id })} className="w-full rounded-xl border p-3 text-left hover:border-green-700"><span className="font-semibold">{address.addressLabel}{address.isDefault ? ' · Default' : ''}</span><span className="block text-xs text-slate-600">{address.addressLine}, {address.city} {address.pincode}</span></button>)}</div> : <p className="text-slate-600">No saved addresses yet.</p>}</section>}
      <section className="space-y-3">
        {authUser && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label>Recipient name<input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" /></label><label>10-digit Indian phone<input inputMode="numeric" maxLength={10} value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-lg border px-3 py-2" /></label></div>}
        <label className="block">6-digit pincode<input inputMode="numeric" maxLength={6} value={pincode} onChange={(event) => setPincode(event.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Address line<input value={addressLine} onChange={(event) => setAddressLine(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="House, street or locality" /></label>
        {authUser && <label className="block">Landmark<input value={landmark} onChange={(event) => setLandmark(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="Nearby landmark" /></label>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><label>City<input value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" /></label><label>State<input value={state} onChange={(event) => setState(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2" /></label></div>
        <Button variant="outline" onClick={() => void useGps()} disabled={busy}><Navigation className="w-4 h-4" /> Use browser location</Button>
        {coordinates.latitude !== undefined && coordinates.longitude !== undefined && <p className="text-xs text-slate-600"><MapPin className="inline w-3 h-3" /> GPS coordinates added</p>}
      </section>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
    </div>
  </Modal>;
};
