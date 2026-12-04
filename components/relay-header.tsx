import { ClipboardPlus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function RelayHeader({ children, homeLink = true }: { children?: ReactNode; homeLink?: boolean }) {
  const brand = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
        <ClipboardPlus size={20} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="text-xl font-semibold tracking-tight">Relay</span>
    </>
  );
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex min-h-17 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        {homeLink ? (
          <Link href="/" aria-label="Relay home" className="flex items-center gap-2.5 rounded-md">{brand}</Link>
        ) : <span className="flex items-center gap-2.5">{brand}</span>}
        {children}
      </div>
    </header>
  );
}
