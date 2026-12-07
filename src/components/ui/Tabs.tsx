import React, { ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  count?: number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'pill' | 'underline';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  variant = 'pill',
  className = '',
}) => {
  if (variant === 'pill') {
    return (
      <div
        className={`inline-flex items-center p-1.5 bg-surface-muted rounded-full border border-line ${className}`}
        role="tablist"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-colors duration-150 cursor-pointer select-none
                ${
                  isActive
                    ? 'bg-brand text-on-brand shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-card/50'
                }`}
            >
              {tab.icon && (
                <span className="inline-flex shrink-0">{tab.icon}</span>
              )}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-on-brand/15 text-on-brand' : 'bg-line text-ink-muted'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Underline variant for enterprise navigation
  return (
    <div
      className={`flex items-center gap-6 border-b border-line overflow-x-auto ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-2 py-3 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer select-none
              ${
                isActive
                  ? 'border-brand text-brand-ink font-semibold'
                  : 'border-transparent text-ink-muted hover:text-ink hover:border-line-strong'
              }`}
          >
            {tab.icon && (
              <span className="inline-flex shrink-0">{tab.icon}</span>
            )}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  isActive ? 'bg-brand-soft text-brand-ink' : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
