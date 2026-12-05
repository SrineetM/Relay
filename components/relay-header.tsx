import { ArrowRightLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function RelayHeader({ children, homeLink = true }: { children?: ReactNode; homeLink?: boolean }) {
  const brand = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground sm:size-9">
        <ArrowRightLeft size={17} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="font-serif text-[2rem] leading-none tracking-tight sm:text-4xl">Relay</span>
    </>
  );
  return (
    <header className="border-b border-foreground/20 bg-background">
      <div className="mx-auto flex min-h-[4.875rem] max-w-7xl flex-wrap items-center justify-between gap-x-2 gap-y-3 px-4 py-3 sm:px-8">
        {homeLink ? (
          <Link href="/" aria-label="Relay home" className="flex min-h-11 items-center gap-2 rounded-md">{brand}</Link>
        ) : <span className="flex min-h-11 items-center gap-2">{brand}</span>}
        {children}
      </div>
    </header>
  );
}
