import type { Brief } from "@/lib/briefs/contracts";
import type { RecordSummary } from "@/lib/records/contracts";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function BriefDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date + "T00:00:00Z"))}</time>;
}

type BriefDocument = Pick<Brief, "title" | "appointmentOn" | "clinicianName" | "questions"> & {
  records: (RecordSummary | Brief["records"][number])[];
};

export function PrintableBrief({ brief, draft = false }: { brief: BriefDocument; draft?: boolean }) {
  const Title = draft ? "h2" : "h1";
  const SectionTitle = draft ? "h3" : "h2";
  const questions = brief.questions.filter((question) => question.trim());
  return (
    <article className="printable-brief min-w-0 wrap-anywhere border bg-card px-5 py-7 shadow-sm sm:px-8 sm:py-9" aria-labelledby="document-title">
      <header className="brief-print-heading border-b pb-5">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-primary pb-3 text-primary">
          <span className="font-serif text-2xl font-semibold tracking-tight">Relay</span>
          <span className="text-xs font-semibold uppercase tracking-widest">Visit brief</span>
        </div>
        <Title id="document-title" className="my-5 font-serif text-3xl leading-tight tracking-tight">{brief.title.trim() || "Untitled visit brief"}</Title>
        {(brief.appointmentOn || brief.clinicianName) && <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {brief.appointmentOn && <div><dt className="text-muted-foreground">Appointment</dt><dd><BriefDate date={brief.appointmentOn} /></dd></div>}
          {brief.clinicianName && <div><dt className="text-muted-foreground">Clinician</dt><dd>{brief.clinicianName}</dd></div>}
        </dl>}
      </header>
      {questions.length > 0 && <section className="brief-print-section mt-5" aria-label="Questions for my specialist">
        <SectionTitle className="font-serif text-xl">Questions for my specialist</SectionTitle>
        <ol className="mt-2 ml-5 list-decimal space-y-1.5 text-sm">{questions.map((question, index) => <li className="brief-print-item pl-1" key={index}>{question}</li>)}</ol>
      </section>}
      {brief.records.length > 0 && (
        <section className={questions.length > 0 ? "brief-print-section mt-5 border-t pt-4" : "brief-print-section mt-5"} aria-label="Selected health records">
          <SectionTitle className="font-serif text-xl">Selected health records</SectionTitle>
          <ul className="divide-y">
            {brief.records.map((record) => (
              <li key={record.id} className="brief-print-item py-3">
                <p className="text-xs text-muted-foreground"><BriefDate date={record.occurredOn} /> &middot; {record.kind === "visit" ? "Visit" : "Lab result"}</p>
                <p className="mt-1 font-semibold">{record.title}</p>
                <p className="text-sm text-muted-foreground">{record.source.name}</p>
                {"summary" in record && <p className="mt-1 text-sm">{record.summary}</p>}
                {"value" in record && <p className="mt-1 text-sm"><strong>{record.value} {record.unit}</strong> &middot; Reference range: {record.referenceRange ?? "Not supplied"}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {draft && !brief.records.length && !questions.length && <p className="my-8 text-sm text-muted-foreground">Your selected records and questions will appear here.</p>}
      {brief.records.length > 0 && <footer className="mt-5 border-t pt-3 text-xs text-muted-foreground">Prepared with fictional sample records.</footer>}
    </article>
  );
}
