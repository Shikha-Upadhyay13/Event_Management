"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] text-sm font-medium transition-[background-color,border-color,box-shadow,transform,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--accent)] !text-[var(--accent-foreground)] shadow-[var(--shadow-sm)] hover:bg-[var(--accent-hover)] hover:!text-[var(--accent-foreground)] hover:shadow-[var(--shadow-md)] active:translate-y-px",
        secondary:
          "bg-[var(--accent-soft)] !text-[var(--accent-hover)] border border-[var(--accent-soft-border)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:!text-[var(--accent-hover)]",
        outline:
          "border border-[var(--border)] bg-[var(--surface)] !text-[var(--foreground)] shadow-[var(--shadow-sm)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] hover:!text-[var(--foreground)]",
        ghost:
          "!text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:!text-[var(--foreground)]",
        danger:
          "bg-[var(--danger-soft)] !text-[var(--danger)] border border-red-200 hover:bg-red-100 hover:!text-[var(--danger)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-[0.55rem] px-3 text-xs",
        lg: "h-12 rounded-[var(--radius-sm)] px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        type={asChild ? type : (type ?? "button")}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
