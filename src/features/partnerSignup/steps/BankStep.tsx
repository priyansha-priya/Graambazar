import React, { FormEvent, useState } from 'react';
import { Landmark } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { saveBank } from '../partnerSignupApi';
import { clean, useStepSave, type StepProps } from './stepKit';

type Field = 'accountHolder' | 'accountNumber' | 'confirmNumber' | 'ifscCode';
const FIELDS: readonly Field[] = ['accountHolder', 'accountNumber', 'ifscCode'];
const ACCOUNT = /^\d{9,18}$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/**
 * Step "Bank account for payouts": the account number is typed twice and compared here, then sent
 * once. Afterwards only its last 4 digits are ever shown.
 */
export const BankStep: React.FC<StepProps & { bankAvailable: boolean }> = ({
  application,
  onSaved,
  onApiError,
  bankAvailable,
}) => {
  const saved = application.bank;
  const [editing, setEditing] = useState(!saved);
  const [holder, setHolder] = useState(saved?.accountHolder ?? application.applicantName ?? '');
  const [number, setNumber] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ifsc, setIfsc] = useState(saved?.ifscCode ?? '');
  const { fieldErrors, setFieldErrors, error, saving, run } = useStepSave<Field>(
    { onSaved, onApiError },
    'Unable to save your bank details right now.'
  );

  if (!bankAvailable) {
    return (
      <p className="text-xs text-ink-muted">
        Bank details cannot be added here yet. Our team will collect them when they call you.
      </p>
    );
  }

  if (saved && !editing) {
    return (
      <div className="space-y-2">
        <div className="rounded-xl border border-line bg-page p-3 flex items-start gap-2.5">
          <Landmark className="w-4 h-4 text-brand-ink shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-ink">{saved.accountHolder}</p>
            <p className="text-ink-muted">
              Account ending {saved.accountLast4} · <span className="font-mono">{saved.ifscCode}</span>
            </p>
          </div>
        </div>
        {application.editable && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
            Change bank account
          </Button>
        )}
      </div>
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors: Partial<Record<Field, string>> = {};
    const accountHolder = clean(holder);
    const accountNumber = number.replace(/\s/g, '');
    const ifscCode = ifsc.replace(/\s/g, '').toUpperCase();
    if (accountHolder.length < 2) errors.accountHolder = 'Please enter the account holder name.';
    if (!ACCOUNT.test(accountNumber)) errors.accountNumber = 'Enter a valid account number (9 to 18 digits).';
    else if (confirm.replace(/\s/g, '') !== accountNumber) errors.confirmNumber = 'The account numbers do not match.';
    if (!IFSC.test(ifscCode)) errors.ifscCode = 'Enter a valid IFSC code, e.g. SBIN0001234.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    void run(() => saveBank({ accountHolder, accountNumber, ifscCode }), FIELDS).then((ok) => {
      if (ok) {
        setNumber('');
        setConfirm('');
        setEditing(false);
      }
    });
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit} noValidate>
      <Input
        label="Account holder name"
        value={holder}
        onChange={(e) => setHolder(e.target.value)}
        error={fieldErrors.accountHolder}
        maxLength={80}
        autoComplete="off"
        required
      />
      <Input
        label="Account number"
        value={number}
        onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 18))}
        error={fieldErrors.accountNumber}
        inputMode="numeric"
        autoComplete="off"
        required
      />
      <Input
        label="Account number again"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 18))}
        onPaste={(e) => e.preventDefault()}
        error={fieldErrors.confirmNumber}
        inputMode="numeric"
        autoComplete="off"
        helperText="Type it again to make sure it is right."
        required
      />
      <Input
        label="IFSC code"
        value={ifsc}
        onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11))}
        error={fieldErrors.ifscCode}
        placeholder="e.g. SBIN0001234"
        helperText="Printed on your cheque book or passbook."
        autoCapitalize="characters"
        autoComplete="off"
        required
      />
      {error && (
        <p className="text-xs text-error font-medium" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        {saved && (
          <Button type="button" variant="secondary" onClick={() => setEditing(false)} disabled={saving}>
            Cancel
          </Button>
        )}
        <Button type="submit" fullWidth isLoading={saving} disabled={saving}>
          Save bank account
        </Button>
      </div>
    </form>
  );
};
