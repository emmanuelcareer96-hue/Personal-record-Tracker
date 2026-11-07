import * as React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "destructive";
  colorHex?: string;
}

export function Badge({
  className,
  variant = "default",
  colorHex,
  children,
  style,
  ...props
}: BadgeProps) {
  const baseStyles =
    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors select-none";

  const variantStyles = {
    default: "bg-foreground text-background",
    secondary: "bg-secondary text-secondary-foreground",
    outline: "border border-border text-foreground",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
    destructive: "bg-destructive/10 text-destructive border border-destructive/20",
  };

  const customStyle: React.CSSProperties = colorHex
    ? {
        backgroundColor: `${colorHex}15`,
        borderColor: `${colorHex}40`,
        color: colorHex,
        ...style,
      }
    : { ...style };

  return (
    <span
      className={twMerge(
        clsx(baseStyles, !colorHex && variantStyles[variant], className)
      )}
      style={customStyle}
      {...props}
    >
      {colorHex && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: colorHex }}
        />
      )}
      {children}
    </span>
  );
}
