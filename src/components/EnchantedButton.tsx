import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { ButtonHTMLAttributes, forwardRef, ReactNode } from "react";

interface EnchantedButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'magic' | 'success' | 'energy' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  icon?: LucideIcon;
  children: ReactNode;
  motivationalMessage?: string;
  asChild?: boolean;
}

export const EnchantedButton = forwardRef<HTMLButtonElement, EnchantedButtonProps>(
  ({ variant = 'default', size = 'default', icon: Icon, children, className, motivationalMessage, ...props }, ref) => {
    
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn(
          // Enhanced visual effects
          "group relative overflow-hidden",
          "hover:shadow-glow transition-all duration-300",
          "active:scale-95",
          
          // Magic sparkle effect for special variants
          variant === 'magic' && "before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent before:translate-x-[-100%] hover:before:translate-x-[100%] before:transition-transform before:duration-700",
          
          className
        )}
        {...props}
      >
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 group-hover:animate-pulse" />}
          <span>{children}</span>
        </div>
        
        {/* Motivational tooltip could be added here */}
        {motivationalMessage && (
          <span className="absolute -top-12 left-1/2 transform -translate-x-1/2 px-2 py-1 bg-black/80 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            {motivationalMessage}
          </span>
        )}
      </Button>
    );
  }
);

EnchantedButton.displayName = "EnchantedButton";