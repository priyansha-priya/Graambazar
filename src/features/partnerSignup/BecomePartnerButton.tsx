import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Store } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { BECOME_PARTNER_PATH, type ReturnState } from '../../routing/routes';

/** "Become a partner" for the partner portal's no-store screens; Back returns to this page. */
export const BecomePartnerButton: React.FC<{ className?: string }> = ({ className }) => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  return (
    <Button
      variant="primary"
      className={className}
      leftIcon={<Store className="w-4 h-4" />}
      onClick={() => navigate(BECOME_PARTNER_PATH, { state: { from: `${pathname}${search}` } satisfies ReturnState })}
    >
      Become a partner
    </Button>
  );
};
