import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "outline" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  default: "border border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border border-input-border bg-transparent text-foreground hover:bg-muted",
  ghost: "border border-transparent text-primary hover:bg-accent",
  danger: "border border-red-300 bg-card text-red-900 hover:bg-red-50",
};

export function buttonVariants(variant: Variant = "default") {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-3.5 sm:px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60",
    styles[variant],
  );
}

export function Button({
  className,
  variant,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button data-slot="button" className={cn(buttonVariants(variant), className)} {...props} />;
}
