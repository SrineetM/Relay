import { ArrowRight, ClipboardList, FlaskConical, History, Printer, Stethoscope } from "lucide-react";
import Link from "next/link";
import { RelayHeader } from "@/components/relay-header";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const steps = [
  { icon: History, title: "Review your timeline", description: "Browse fictional visits and lab results. Filter by provider, date, or record type." },
  { icon: ClipboardList, title: "Build a visit brief", description: "Choose relevant records and write the questions you want to ask." },
  { icon: Printer, title: "Bring it with you", description: "Print your saved brief or export it as a PDF from your browser." },
];

export default function Home() {
  return (
    <>
      <RelayHeader>
        <nav aria-label="Account" className="flex flex-wrap items-center gap-2">
          <Link href="/login" className={buttonVariants("ghost")}>Sign in</Link>
          <Link href="/signup" className={buttonVariants()}>Create account</Link>
        </nav>
      </RelayHeader>
      <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-8">
        <section aria-labelledby="intro" className="grid items-center gap-10 py-10 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-12 md:py-18 lg:gap-18">
          <div>
            <h1 id="intro" className="max-w-xl font-serif text-4xl leading-[1.08] tracking-tight text-primary sm:text-5xl lg:text-6xl">
              Prepare for your next specialist visit.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
              Relay brings visits and lab results into one private timeline. Choose what matters for your appointment and turn it into a printable brief with your own questions.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/signup" className={buttonVariants()}>Create your account <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="/login" className={buttonVariants("outline")}>Sign in</Link>
            </div>
            <p className="mt-4 text-sm leading-5 text-muted-foreground">The class demo uses fictional sample records.</p>
          </div>
          <div className="rounded-3xl border border-primary/10 bg-muted p-4 sm:p-7" aria-labelledby="example-title">
            <Card className="p-5 sm:p-6">
              <h2 id="example-title" className="text-lg font-semibold tracking-tight">Example health timeline</h2>
              <ul className="mt-2 divide-y">
                <li className="flex items-start gap-3 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-primary"><Stethoscope size={16} aria-hidden="true" /></span>
                  <div><p className="font-medium">Specialty follow-up</p><p className="text-sm text-muted-foreground">Visit &middot; Cedar Bridge Specialty Clinic</p></div>
                </li>
                <li className="flex items-start gap-3 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-900"><FlaskConical size={16} aria-hidden="true" /></span>
                  <div><p className="font-medium">Hemoglobin</p><p className="text-sm text-muted-foreground">Lab result &middot; Harbor Point Laboratory</p></div>
                </li>
              </ul>
              <div className="mt-2 flex items-start gap-3 rounded-lg bg-background p-3">
                <ClipboardList size={19} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <div><p className="font-medium">Specialist visit brief</p><p className="text-sm text-muted-foreground">Selected records and questions in one place.</p></div>
              </div>
            </Card>
          </div>
        </section>
        <section aria-label="How Relay works" className="grid gap-4 border-t pt-7 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3 rounded-xl border bg-card p-4 sm:flex-col lg:flex-row">
              <Icon size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p></div>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
