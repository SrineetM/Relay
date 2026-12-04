import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  loading: { icon: LoaderCircle, colors: "border-border bg-card text-muted-foreground" },
  success: { icon: CircleCheck, colors: "border-emerald-200 bg-emerald-50 text-emerald-950" },
  error: { icon: CircleAlert, colors: "border-red-200 bg-red-50 text-red-900" },
};

export function Feedback({ tone, children, className }: {
  tone: keyof typeof tones; children: ReactNode; className?: string;
}) {
  const { icon: Icon, colors } = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-5", colors, className)}>
      <Icon size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
