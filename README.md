# Relay

Relay is a web application that helps users organize their health records and prepare for specialist appointments.

## Features

- Create an account and access a personal workspace.
- Import sample health records from different healthcare providers.
- View and filter medical visits and lab results.
- Create, edit, and delete visit briefs.
- Add relevant health records and questions to a visit brief.
- Print or save visit briefs as a PDF.

## Technologies Used

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase
- PostgreSQL
- Drizzle ORM
- tRPC
- TanStack Query
- Vercel

## Live Website

https://relay-healthcare.vercel.app

## About

This application was developed for the COMP 426 final project at UNC-Chapel Hill. All bundled health records are fictional and intended for demonstration purposes.

## Showcase walkthrough (about six minutes)

Use the deployed site and a confirmed demo account. Sign in before recording. For a first-import shot, rehearse with a different account because importing the same dataset twice keeps the existing records. Use fictional appointment details throughout.

| Time | On screen | Talking point |
| --- | --- | --- |
| 0:00–0:40 | Homepage sample brief | Introduce Relay and the team. Imagine preparing for a specialist visit with records spread across three providers. Show what the patient can bring to the appointment. |
| 0:40–1:40 | Signed-in workspace | Import the sample records. Filter to lab results, expand Hemoglobin, and point out its source and date. |
| 1:40–3:20 | Brief editor | Create a “Specialist follow-up” brief. Select the specialty visit and Hemoglobin. Type “Which previous results would be helpful to bring to my next visit?” Show the document changing as you type. |
| 3:20–4:00 | Saved brief and print view | Save, open the print view, then open the browser print dialog. Show the handout a patient can take with them. |
| 4:00–5:20 | Workspace and architecture | Explain one challenge your team actually encountered. Possible code to demonstrate includes duplicate-safe imports, user-scoped record selection, and revision checks for simultaneous edits. |
| 5:20–6:00 | Finished brief | Discuss a future extension, such as a patient-reviewed document import. Close with what a patient can do today. |

Assign a speaking or driving segment to every teammate. Rehearse the deployed path, check the recording length, and submit the video, deployment, and repository links to Gradescope.

**Architecture for showcase questions.** Supabase authenticates the user. The React client calls eight authenticated tRPC procedures asynchronously. PostgreSQL stores five application tables. One import has many health records. A brief can contain several records, and the same record can appear in several briefs through the brief_records join table. The print route reads the saved brief for the signed-in owner.
