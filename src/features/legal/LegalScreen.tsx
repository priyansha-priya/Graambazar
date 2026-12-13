import React from 'react';
import { LegalPage } from './LegalPage';
import { PRIVACY_POLICY } from './privacyPolicy';
import { TERMS_AND_CONDITIONS } from './termsAndConditions';

/** `/privacy-policy` and `/terms-and-conditions` (loaded on demand from App). */
export const LegalScreen: React.FC<{ page: 'privacy' | 'terms' }> = ({ page }) =>
  page === 'privacy' ? <LegalPage key="privacy" kind="privacy" doc={PRIVACY_POLICY} /> : <LegalPage key="terms" kind="terms" doc={TERMS_AND_CONDITIONS} />;
