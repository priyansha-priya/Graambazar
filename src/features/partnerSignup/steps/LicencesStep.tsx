import React, { FormEvent, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { saveLicences, type LicencesInput } from '../partnerSignupApi';
import { useStepSave, type StepProps } from './stepKit';

type Field = keyof LicencesInput;
const FIELDS: readonly Field[] = ['fssaiNumber', 'gstOrTradeNumber', 'agriLicenseNumber', 'panNumber', 'aadhaarLast4'];

const FSSAI = /^\d{14}$/;
const TRADE = /^[A-Z0-9][A-Z0-9/-]{3,39}$/;
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;
const LAST4 = /^\d{4}$/;

const code = (value: string) => value.replace(/\s/g, '').toUpperCase();

/**
 * Step "Licences and ID numbers": only the numbers whose document this partner must upload, plus
 * PAN. Aadhaar: the last 4 digits only. PAN and Aadhaar come back masked, so they start empty.
 */
export const LicencesStep: React.FC<StepProps> = ({ application, onSaved, onApiError }) => {
  const required = new Set(application.requiredDocuments.map((d) => d.docCode));
  const saved = application.licences;
  const [fssai, setFssai] = useState(saved.fssaiNumber ?? '');
  const [gst, setGst] = useState(saved.gstOrTradeNumber ?? '');
  const [agri, setAgri] = useState(saved.agriLicenseNumber ?? '');
  const [pan, setPan] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const { fieldErrors, setFieldErrors, error, setError, saving, run } = useStepSave<Field>(
    { onSaved, onApiError },
    'Unable to save your licences right now.'
  );

  const showFssai = required.has('FSSAI') || Boolean(saved.fssaiNumber);
  const showGst = required.has('GST_TRADE') || Boolean(saved.gstOrTradeNumber);
  const showAgri = required.has('AGRI_LICENSE') || Boolean(saved.agriLicenseNumber);
  const showAadhaar = required.has('AADHAAR') || Boolean(saved.aadhaarMasked);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const input: LicencesInput = {};
    const errors: Partial<Record<Field, string>> = {};
    // Editable numbers: send them when changed ('' clears a saved one).
    const text: [Field, boolean, string, string | undefined, RegExp, string][] = [
      ['fssaiNumber', showFssai, fssai, saved.fssaiNumber, FSSAI, 'The FSSAI licence number has 14 digits.'],
      ['gstOrTradeNumber', showGst, gst, saved.gstOrTradeNumber, TRADE, 'Enter a GSTIN or trade licence number (letters, digits, / or -).'],
      ['agriLicenseNumber', showAgri, agri, saved.agriLicenseNumber, TRADE, 'Enter the agri input licence number (letters, digits, / or -).'],
    ];
    for (const [field, shown, value, before, pattern, message] of text) {
      if (!shown) continue;
      const v = code(value);
      if (v === (before ?? '')) continue;
      if (v && !pattern.test(v)) errors[field] = message;
      else input[field] = v;
    }
    // Masked numbers: only when typed.
    const panValue = code(pan);
    if (panValue) {
      if (PAN.test(panValue)) input.panNumber = panValue;
      else errors.panNumber = 'Enter a valid PAN, e.g. ABCDE1234F.';
    }
    if (showAadhaar && aadhaar) {
      if (LAST4.test(aadhaar)) input.aadhaarLast4 = aadhaar;
      else errors.aadhaarLast4 = 'Enter only the last 4 digits of your Aadhaar.';
    }
    setFieldErrors(errors);
    setError(null);
    if (Object.keys(errors).length > 0) return;
    if (Object.keys(input).length === 0) {
      setError('Nothing has changed.');
      return;
    }
    void run(() => saveLicences(input), FIELDS).then((ok) => {
      if (ok) {
        setPan('');
        setAadhaar('');
      }
    });
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit} noValidate>
      {showFssai && (
        <Input
          label="FSSAI licence number"
          value={fssai}
          onChange={(e) => setFssai(e.target.value.replace(/\D/g, '').slice(0, 14))}
          error={fieldErrors.fssaiNumber}
          inputMode="numeric"
          placeholder="14 digits"
          required={required.has('FSSAI')}
        />
      )}
      {showGst && (
        <Input
          label="GSTIN or trade licence number"
          value={gst}
          onChange={(e) => setGst(e.target.value.toUpperCase())}
          error={fieldErrors.gstOrTradeNumber}
          maxLength={40}
          autoCapitalize="characters"
          required={required.has('GST_TRADE')}
        />
      )}
      {showAgri && (
        <Input
          label="Agri input licence number"
          value={agri}
          onChange={(e) => setAgri(e.target.value.toUpperCase())}
          error={fieldErrors.agriLicenseNumber}
          maxLength={40}
          autoCapitalize="characters"
          required={required.has('AGRI_LICENSE')}
        />
      )}
      <Input
        label="PAN"
        value={pan}
        onChange={(e) => setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
        error={fieldErrors.panNumber}
        placeholder={saved.panMasked ? 'Type a new PAN to change it' : 'e.g. ABCDE1234F'}
        helperText={saved.panMasked ? `Saved: ${saved.panMasked}` : undefined}
        autoCapitalize="characters"
        autoComplete="off"
        required={required.has('PAN') && !saved.panMasked}
      />
      {showAadhaar && (
        <Input
          label="Aadhaar: last 4 digits only"
          value={aadhaar}
          onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 4))}
          error={fieldErrors.aadhaarLast4}
          inputMode="numeric"
          placeholder="1234"
          helperText={
            saved.aadhaarMasked
              ? `Saved: ${saved.aadhaarMasked}`
              : 'Never share your full Aadhaar number. We only keep the last 4 digits.'
          }
          autoComplete="off"
          required={required.has('AADHAAR') && !saved.aadhaarMasked}
        />
      )}
      {error && (
        <p className="text-xs text-error font-medium" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" fullWidth isLoading={saving} disabled={saving}>
        Save licences
      </Button>
    </form>
  );
};
