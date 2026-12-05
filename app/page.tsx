import { ArrowDown, ArrowRight, ClipboardList, FlaskConical, History, Printer, Stethoscope } from "lucide-react";
import Link from "next/link";
import { RelayHeader } from "@/components/relay-header";
import { buttonVariants } from "@/components/ui/button";
import { loadSampleDataset } from "@/server/api/sample-dataset";

const steps = [
  { icon: History, title: "Review your timeline", description: "Browse fictional visits and lab results. Filter by provider, date, or record type." },
  { icon: ClipboardList, title: "Build your brief", description: "Pick the records that matter and write the questions you want to bring." },
  { icon: Printer, title: "Bring it to your appointment", description: "Print your brief or save it as a PDF from your browser." },
];

const sampleDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const labValue = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

function SampleBrief() {
  const records = loadSampleDataset().slice(0, 2);

  return (
    <figure id="sample-brief" tabIndex={-1} className="relay-sample scroll-mt-5 bg-primary px-4 pb-5 pt-5 text-primary-foreground sm:px-8 sm:pb-7 sm:pt-7 lg:px-10">
      <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold">
        <span>Sample visit brief</span>
        <span className="text-white/85">Fictional records</span>
      </figcaption>
      <article className="relay-sample-sheet bg-card p-5 text-foreground sm:px-7 sm:py-6" aria-labelledby="sample-title">
        <header className="border-b border-foreground pb-3">
          <h2 id="sample-title" className="font-serif text-4xl leading-none tracking-tight sm:text-5xl">Specialist follow-up</h2>
          <p className="mt-2 text-sm text-muted-foreground">Cedar Bridge Specialty Clinic</p>
        </header>
        <section aria-labelledby="sample-records-title" className="mt-4">
          <h3 id="sample-records-title" className="text-sm font-semibold text-primary">Selected records</h3>
          <ul className="mt-1 divide-y">
            {records.map((record) => {
              const Icon = record.kind === "visit" ? Stethoscope : FlaskConical;
              return (
                <li key={record.sourceRecordKey} className="flex gap-3 py-2.5">
                  <Icon size={17} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold">{record.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <time dateTime={record.occurredOn}>{sampleDate.format(new Date(record.occurredOn + "T00:00:00Z"))}</time>
                      <span aria-hidden="true"> · </span>
                      <span className="sr-only">, </span>
                      {record.kind === "visit" ? "Visit" : record.sourceName}
                    </p>
                    {record.labValue !== null && (
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        <span className="font-semibold tabular-nums text-foreground">{labValue.format(Number(record.labValue))} {record.labUnit}</span>
                        {record.labReferenceRange && <> · Reference range {record.labReferenceRange}</>}
                      </p>
                    )}
                    {record.visitSummary && <p className="mt-1 text-xs leading-5 text-muted-foreground">{record.visitSummary}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="sample-questions-title" className="mt-2 border-t pt-3">
          <h3 id="sample-questions-title" className="text-sm font-semibold text-primary">Question for my specialist</h3>
          <p className="mt-1 text-sm leading-5">Which results should we review at my next visit?</p>
        </section>
      </article>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <RelayHeader>
        <nav aria-label="Account" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Link href="/login" className={buttonVariants("ghost")}>Sign in</Link>
          <Link href="/signup" className={buttonVariants("outline")}>Create account</Link>
        </nav>
      </RelayHeader>
      <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-8 sm:pb-14">
        <section aria-labelledby="intro" className="grid items-center gap-8 py-9 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.03fr)] lg:gap-11 lg:py-12 xl:gap-16">
          <div className="max-w-[41rem]">
            <h1 id="intro" className="max-w-[11ch] font-serif text-[clamp(4rem,8vw,6rem)] leading-[0.88] tracking-[-0.035em]">
              Prepare for your <em className="font-normal text-primary">next specialist visit.</em>
            </h1>
            <p className="mt-6 max-w-[36ch] text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Bring the records that matter and the questions you want to ask, together in one printable visit brief.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
              <Link href="/signup" className={buttonVariants()}>Create account <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="#sample-brief" className={buttonVariants("ghost")}>See a sample brief <ArrowDown size={16} aria-hidden="true" /></Link>
            </div>
            <p className="mt-4 text-sm leading-5 text-muted-foreground">Try Relay with fictional visits and lab results.</p>
          </div>
          <SampleBrief />
        </section>
        <section aria-label="How Relay works" className="border-t border-foreground/65">
          <ol className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3 py-5 sm:px-4 sm:first:pl-0 sm:last:pr-0 lg:px-6">
                <Icon size={20} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold leading-6">{title}</h2>
                  <p className="mt-1 max-w-[32ch] text-sm leading-6 text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
