import type { Brief } from "@/lib/briefs/contracts";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function BriefDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date + "T00:00:00Z"))}</time>;
}

export function PrintableBrief({ brief }: { brief: Brief }) {
  return (
    <article className="printable-brief rounded-2xl border bg-card p-5 shadow-xs sm:p-8" aria-labelledby="print-brief-title">
      <header className="brief-print-heading border-b pb-4">
        <p className="text-sm font-semibold text-primary">Relay visit brief</p>
        <h1 id="print-brief-title" className="my-2 text-3xl font-semibold tracking-tight">{brief.title}</h1>
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[minmax(8rem,auto)_minmax(0,1fr)]">
          <div>
            <dt className="font-semibold">Appointment date</dt>
            <dd>{brief.appointmentOn ? <BriefDate date={brief.appointmentOn} /> : "Not entered"}</dd>
          </div>
          <div>
            <dt className="font-semibold">Clinician</dt>
            <dd>{brief.clinicianName ?? "Not entered"}</dd>
          </div>
        </dl>
        {brief.records.length > 0 && <p className="mt-3 text-sm font-medium">Health records in this brief are fictional sample data.</p>}
      </header>
      {brief.records.length > 0 && (
        <section className="brief-print-section" aria-labelledby="print-records">
          <h2 id="print-records" className="text-xl font-semibold">Selected health records</h2>
          <ul className="divide-y">
            {brief.records.map((record) => (
              <li key={record.id} className="brief-print-item py-2.5">
                <h3 className="font-semibold">{record.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {record.source.name} &middot; <BriefDate date={record.occurredOn} /> &middot; {record.kind === "visit" ? "Visit" : "Lab result"}
                </p>
                {record.kind === "visit" ? <p>{record.summary}</p> : (
                  <p>
                    <strong>Result:</strong> <span className="tabular-nums">{record.value}</span> {record.unit}
                    {" "}&middot; <strong>Reference range:</strong> {record.referenceRange ?? "Not supplied"}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {brief.questions.length > 0 && (
        <section className="brief-print-section" aria-labelledby="print-questions">
          <h2 id="print-questions" className="text-xl font-semibold">Questions for my specialist</h2>
          <ol className="ml-6 list-decimal space-y-1">
            {brief.questions.map((question, index) => (
              <li className="brief-print-item" key={index}>{question}</li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
