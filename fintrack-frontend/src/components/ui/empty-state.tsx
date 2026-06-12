import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface EmptyStateAction {
  label: string;
  onClick: () => void;
  variant?: 'default' | 'outline' | 'ghost';
  icon?: LucideIcon;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: EmptyStateAction[];
  hint?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  iconClassName?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actions = [],
  hint,
  className,
  size = 'md',
  iconClassName,
}: EmptyStateProps) {
  const sizeMap = {
    sm: { wrapper: 'py-10', icon: 'w-10 h-10', iconWrap: 'w-16 h-16', title: 'text-base', desc: 'text-sm', gap: 'gap-3' },
    md: { wrapper: 'py-16', icon: 'w-12 h-12', iconWrap: 'w-20 h-20', title: 'text-lg', desc: 'text-sm', gap: 'gap-4' },
    lg: { wrapper: 'py-20', icon: 'w-14 h-14', iconWrap: 'w-24 h-24', title: 'text-xl', desc: 'text-base', gap: 'gap-5' },
  };
  const s = sizeMap[size];

  return (
    <div className={cn('flex flex-col items-center justify-center text-center', s.wrapper, className)}>
      {/* Layered icon with decorative rings */}
      <div className="relative mb-6">
        <div className={cn('rounded-2xl bg-muted/60 flex items-center justify-center relative', s.iconWrap)}>
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/5" />
          <Icon className={cn('relative z-10 text-emerald-500', s.icon, iconClassName)} strokeWidth={1.5} />
        </div>
        {/* Decorative dots */}
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400/40 animate-pulse" />
        <span className="absolute -bottom-1 -left-1 w-2 h-2 rounded-full bg-teal-400/40 animate-pulse delay-300" />
      </div>

      <h3 className={cn('font-semibold text-foreground mb-1.5', s.title)}>{title}</h3>
      <p className={cn('text-muted-foreground max-w-sm leading-relaxed', s.desc)}>{description}</p>

      {hint && (
        <p className="mt-2 text-xs text-muted-foreground/60 max-w-xs italic">{hint}</p>
      )}

      {actions.length > 0 && (
        <div className={cn('flex flex-wrap items-center justify-center mt-6', s.gap)}>
          {actions.map((action, i) => {
            const ActionIcon = action.icon;
            return (
              <Button
                key={i}
                variant={action.variant ?? (i === 0 ? 'default' : 'outline')}
                onClick={action.onClick}
                className={cn(
                  'gap-2',
                  i === 0 && action.variant === undefined
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm shadow-emerald-500/30'
                    : ''
                )}
              >
                {ActionIcon && <ActionIcon className="w-4 h-4" />}
                {action.label}
              </Button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface FilteredEmptyStateProps {
  onClear: () => void;
  className?: string;
}

export function FilteredEmptyState({ onClear, className }: FilteredEmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 text-center', className)}>
      <div className="w-14 h-14 rounded-xl bg-muted/60 flex items-center justify-center mb-4">
        <svg className="w-7 h-7 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
        </svg>
      </div>
      <p className="font-medium text-sm text-foreground mb-1">No results found</p>
      <p className="text-xs text-muted-foreground mb-4">Try adjusting your filters or search terms</p>
      <Button variant="outline" size="sm" onClick={onClear}>Clear filters</Button>
    </div>
  );
}
