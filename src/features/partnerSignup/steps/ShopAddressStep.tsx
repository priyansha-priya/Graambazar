import React, { FormEvent, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { useLocation } from '../../../contexts/LocationContext';
import { saveShop } from '../partnerSignupApi';
import { clean, useStepSave, type StepProps } from './stepKit';

type Field = 'addressLine' | 'locality' | 'city' | 'district' | 'state' | 'pincode' | 'latitude';
const FIELDS: readonly Field[] = ['addressLine', 'locality', 'city', 'district', 'state', 'pincode', 'latitude'];
const PINCODE = /^[1-9][0-9]{5}$/;

/** Step "Shop address": address, area, city, district, state, pincode and an optional map point. */
export const ShopAddressStep: React.FC<StepProps> = ({ application, onSaved, onApiError }) => {
  const { locateMe } = useLocation();
  const shop = application.shop;
  const [addressLine, setAddressLine] = useState(shop.addressLine ?? '');
  const [locality, setLocality] = useState(shop.locality ?? '');
  const [city, setCity] = useState(shop.city ?? '');
  const [district, setDistrict] = useState(shop.district ?? '');
  const [state, setState] = useState(shop.state ?? '');
  const [pincode, setPincode] = useState(application.pincode ?? '');
  const [point, setPoint] = useState<{ latitude: number; longitude: number } | null>(
    shop.latitude !== undefined && shop.longitude !== undefined ? { latitude: shop.latitude, longitude: shop.longitude } : null
  );
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const { fieldErrors, setFieldErrors, error, saving, run } = useStepSave<Field>(
    { onSaved, onApiError },
    'Unable to save your shop address right now.'
  );

  const fillFromCurrentLocation = async () => {
    if (locating) return;
    setLocating(true);
    setLocateError(null);
    try {
      const place = await locateMe();
      setPoint({ latitude: place.latitude, longitude: place.longitude });
      if (place.pincode) setPincode(place.pincode);
      if (place.city) setCity(place.city);
      if (place.state) setState(place.state);
      if (place.area && !locality.trim()) setLocality(place.area);
    } catch (e) {
      setLocateError(e instanceof Error ? e.message : 'Could not find your location. Please type the address.');
    } finally {
      setLocating(false);
    }
  };

  const validate = () => {
    const errors: Partial<Record<Field, string>> = {};
    const len = (v: string) => clean(v).length;
    if (len(addressLine) < 5) errors.addressLine = 'Please enter the shop address (at least 5 characters).';
    if (locality.trim() && len(locality) < 2) errors.locality = 'Area / locality is too short.';
    if (len(city) < 2) errors.city = 'Please enter the city or town.';
    if (district.trim() && len(district) < 2) errors.district = 'District is too short.';
    if (len(state) < 2) errors.state = 'Please enter the state.';
    if (!PINCODE.test(pincode.trim())) errors.pincode = 'Please enter a valid 6-digit pincode.';
    return errors;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    void run(
      () =>
        saveShop({
          addressLine: clean(addressLine),
          city: clean(city),
          state: clean(state),
          pincode: pincode.trim(),
          ...(locality.trim() ? { locality: clean(locality) } : {}),
          ...(district.trim() ? { district: clean(district) } : {}),
          ...(point ? point : {}),
        }),
      FIELDS
    );
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit} noValidate>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        fullWidth
        isLoading={locating}
        disabled={locating}
        leftIcon={<LocateFixed className="w-3.5 h-3.5" />}
        onClick={() => void fillFromCurrentLocation()}
      >
        Use my current location
      </Button>
      {locateError && (
        <p className="text-xs text-error" role="alert">
          {locateError}
        </p>
      )}
      {point && (
        <p className="text-[11px] text-ink-muted flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-success" /> Shop location saved on the map
          <button type="button" className="underline cursor-pointer ml-1" onClick={() => setPoint(null)}>
            Remove
          </button>
        </p>
      )}
      {fieldErrors.latitude && (
        <p className="text-xs text-error" role="alert">
          {fieldErrors.latitude}
        </p>
      )}
      <Input
        label="Shop address"
        value={addressLine}
        onChange={(e) => setAddressLine(e.target.value)}
        error={fieldErrors.addressLine}
        placeholder="Shop number, building, street"
        maxLength={200}
        autoComplete="address-line1"
        required
      />
      <Input
        label="Area / locality"
        value={locality}
        onChange={(e) => setLocality(e.target.value)}
        error={fieldErrors.locality}
        maxLength={100}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="City or town"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          error={fieldErrors.city}
          maxLength={80}
          autoComplete="address-level2"
          required
        />
        <Input
          label="District"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          error={fieldErrors.district}
          maxLength={80}
        />
        <Input
          label="State"
          value={state}
          onChange={(e) => setState(e.target.value)}
          error={fieldErrors.state}
          maxLength={60}
          autoComplete="address-level1"
          required
        />
        <Input
          label="Pincode"
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          error={fieldErrors.pincode}
          inputMode="numeric"
          autoComplete="postal-code"
          required
        />
      </div>
      {error && (
        <p className="text-xs text-error font-medium" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" fullWidth isLoading={saving} disabled={saving}>
        Save shop address
      </Button>
    </form>
  );
};
