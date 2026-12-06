/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { PageHeader } from '../../../components/layout/PageHeader';

export interface MasterPageShellProps {
  title: string;
  subtitle: string;
  totalCount: number;
  activeCount: number;
  addButtonLabel: string;
  onAddNew?: () => void;
  canManage: boolean;
  feedback?: string | null;
  children: React.ReactNode;
}

export const MasterPageShell: React.FC<MasterPageShellProps> = ({
  title,
  subtitle,
  totalCount,
  activeCount,
  addButtonLabel,
  onAddNew,
  canManage,
  feedback,
  children,
}) => {
  return (
    <div className="space-y-5 text-left">
      <PageHeader
        title={title}
        description={subtitle}
        badge={
          <Badge variant="neutral" size="sm">
            {activeCount} active of {totalCount}
          </Badge>
        }
        actions={
          canManage && onAddNew ? (
            <Button variant="primary" size="sm" onClick={onAddNew} leftIcon={<Plus className="w-4 h-4" />}>
              {addButtonLabel}
            </Button>
          ) : undefined
        }
      />

      {feedback && (
        <div
          role="status"
          className="p-3.5 bg-success-soft border border-success-line text-success-ink text-xs font-semibold rounded-xl flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {children}
    </div>
  );
};
