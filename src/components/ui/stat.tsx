import { forwardRef, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral';
  icon?: LucideIcon;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'premium';
}

const variantStyles = {
  default: 'bg-surface-1 text-text-primary border-border-muted',
  success: 'bg-surface-2 border-success/40',
  warning: 'bg-surface-2 border-warning/40',
  danger: 'bg-surface-2 border-destructive/40',
  premium: 'bg-surface-2 border-gold/40',
};

const trendStyles = {
  up: 'text-accent',
  down: 'text-destructive',
  neutral: 'text-text-secondary',
};

const trendIcons = {
  up: '▲',
  down: '▼',
  neutral: '━',
};

const Stat = forwardRef<HTMLDivElement, StatProps>(
  ({ className, label, value, trend, icon: Icon, variant = 'default', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'stat p-4 rounded-xl2 shadow-soft border',
          variantStyles[variant],
          className
        )}
        {...props}
      >
        {Icon && (
          <div className="mb-2">
            <Icon className={cn(
              'w-5 h-5',
              variant === 'premium' ? 'text-gold' : 'text-text-secondary'
            )} />
          </div>
        )}
        <div className="label text-text-secondary text-sm font-medium mb-1">
          {label}
        </div>
        <div className={cn(
          'value text-3xl font-semibold tracking-tight',
          variant === 'premium' ? 'text-gold' : 'text-text-primary'
        )}>
          {value}
        </div>
        {trend && (
          <div className={cn('text-sm mt-2 font-medium', trendStyles[trend])}>
            {trendIcons[trend]} {trend === 'up' ? 'Em alta' : trend === 'down' ? 'Em baixa' : 'Estável'}
          </div>
        )}
      </div>
    );
  }
);

Stat.displayName = "Stat";

export { Stat };
