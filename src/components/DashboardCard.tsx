import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface DashboardCardProps {
  title: string;
  children: ReactNode;
  icon?: LucideIcon;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'accent' | 'magic' | 'energy';
  className?: string;
  onClick?: () => void;
}

const variantStyles = {
  default: "bg-card hover:bg-card-hover border-border hover:shadow-card transition-all duration-300",
  primary: "bg-gradient-primary text-white shadow-glow hover:shadow-card-hover hover:scale-105 transition-all duration-300",
  success: "bg-gradient-success text-white shadow-lg hover:shadow-card-hover hover:scale-105 transition-all duration-300",
  warning: "bg-gradient-accent text-white shadow-lg hover:shadow-card-hover hover:scale-105 transition-all duration-300", 
  accent: "bg-gradient-subtle border-primary/20 hover:border-primary/40 hover:shadow-card transition-all duration-300",
  magic: "bg-gradient-magic text-white shadow-glow hover:shadow-card-hover hover:animate-float transition-all duration-300",
  energy: "bg-gradient-energy text-white shadow-glow hover:shadow-card-hover hover:animate-pulse-glow transition-all duration-300",
};

export function DashboardCard({ 
  title, 
  children, 
  icon: Icon, 
  variant = 'default',
  className = "",
  onClick
}: DashboardCardProps) {
  return (
    <Card 
      className={`
        transition-all duration-300 hover:scale-105 cursor-pointer group
        ${variantStyles[variant]}
        ${className}
      `}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-3 text-lg font-semibold">
          {Icon && (
            <div className={`
              p-2 rounded-xl transition-all duration-300 group-hover:animate-pulse
              ${variant === 'default' ? 'bg-primary/10 text-primary' : 'bg-white/20 text-current'}
            `}>
              <Icon className="w-5 h-5" />
            </div>
          )}
          <span className="group-hover:text-white transition-colors duration-300">
            {title}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  );
}