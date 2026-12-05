# Excel Module — Roadmap

Slice roadmap for the `module:excel` backlog (3 open issues). Each slice ships as its own branch/PR with its own plan folder (`docs\modules\excel\us-XX-...-plan\`, same format as prior modules), authored **just-in-time** when the slice starts so it absorbs what earlier slices taught. This README records the agreed decomposition and the design decisions locked during planning (29 September 2026), so slice plans don't re-litigate them.

**Prerequisite:** the [first-submission slice](../student-form/us-33-first-submission-plan/README.md) (student-form slice 3) — the Excel reads `Submission` / `SlotRequest` rows, and its summary sheet already counts them through `ISubmissionQueries`.

**What exists already:** the publications module shipped the whole delivery path around a placeholder. `IExcelGenerator` (`PlaceholderExcelGenerator`, ClosedXML) is called by the admin download (`GET api/publications/{id}/excel?teacherId=…`, `DownloadPublicationExcelInteractor`) and by `PublicationClosedHandler` at every close, which builds the versioned subject and hands the file to `IEmailSender` (`LoggingEmailSender` — logs, never sends). The summary sheet already shows real per-slot counts (slice-3 decision 16); the detail sheet is a header row only.

## Slices

| Slice | Content | Issues |
|-------|---------|--------|
| 1. Request detail sheet — [plan](us-46-excel-detail-sheet-plan/README.md) | Sheet 2 lists one row per Slot Request with Day, Slot, Student name, National ID, Phone, Transmission, Session type, Rank, Target count, Constraints — sorted by day, slot, rank; Hebrew, right-to-left | [#46](https://github.com/silagy/DrivingLessonsBooking/issues/46) |
| 2. Summary sheet — [plan](us-45-excel-summary-sheet-plan/README.md) | Sheet 1 in Hebrew/RTL: slots × Sunday–Friday grid of request counts, Unavailable slots visibly blocked, Friday Afternoon/Evening cells absent | [#45](https://github.com/silagy/DrivingLessonsBooking/issues/45) |
| 3. Versioned email — [plan](us-44-versioned-excel-email-plan/README.md) | A real `IEmailSender` (MailKit over SMTP to AWS SES, ADR 0005) sending the two-sheet file to each teacher's contact email at every close, Hebrew subject "בקשות לשבוע N - {teacher} - גרסה K" | [#44](https://github.com/silagy/DrivingLessonsBooking/issues/44) |
| 4. Customer feedback ([plan](detail-sheet-feedback-plan/README.md)) | Sheet 2 drops National ID, Phone and Transmission, and adds the student's car name and "requested lessons" as `{target} מתוך {picks}` | none (customer feedback, 18 October 2026) |
| 5. Chronological picks ([intent](chronological-picks-intent.md) · [plan](chronological-picks-plan/README.md)) | Sheet 2 drops rank, numbers each student's slots `{position} מתוך {picks}` from Sunday morning to Friday evening, and keeps the target count in its own column | none (customer feedback, 26 October 2026) |
| 6. Sheet per car ([plan](sheet-per-car-plan/README.md)) | The detail sheet splits into one sheet per car, named after the car, with the car's name as a title row and no car column | none (customer request, 1 November 2026) |
| 7. All-teachers file ([plan](school-file-plan/README.md)) | Administrators download one file per week: every Teacher's summary grid stacked on `סיכום`, then one sheet per car across all Teachers with a Teacher column | none (customer request, 1 November 2026) |
| 8. Not submitted sheet ([intent](../publications/closed-week-submissions-intent.md) · [plan](../publications/closed-week-submissions-plan/README.md)) | A `לא הגישו` sheet after the car sheets: the Teacher's active Students with no Submission in the Publication, with name, phone and current car, by Student name, and one `כל התלמידים הגישו` row when nobody is missing; the all-teachers file has the same sheet for the whole school with a `מורה` column, by Teacher and then Student name | none (customer request, 5 December 2026) |

Slice 1 goes first because the detail sheet is what a teacher books from; slice 3 goes last because it only changes delivery of a file the first two slices finish.

## Locked decisions (29 September 2026)

| # | Decision |
|---|----------|
| 1 | **The workbook is Hebrew and right-to-left.** Headers and enum values (days, slots, transmission, session type) are Hebrew; student names and constraints stay as entered. Wording follows the client's `he.json` (admin wording where admin and student differ: אוטומטי / ידני). Slice 1 does the detail sheet; slice 2 converts the summary sheet. |
| 2 | **One file per teacher per publication** (requirements §9, ADR 0003), generated on demand from current data at download and at every close — no stored snapshot. |
| 3 | **A teacher's file covers the submissions made against that teacher's week schedule** for the publication — the same scope as the dashboard and summary counts (slice-3 decision 5). A student rebound to another teacher keeps their already-submitted rows on the old teacher's file until they revise. |
| 4 | **Every stored request is listed**, including those of Inactive Students (deactivated after submitting; since #92 a roster upload no longer deactivates anyone) and of slots the admin marked Unavailable after the student submitted. The file agrees with the summary counts; the teacher decides what to book. |
| 5 | **The car name comes from the student's current roster car**, including a car that was soft-deleted since (the Excel must never drop a row because a car was removed from the pool). Until slice 4 this decision was about the car's transmission. |
| 6 | **Excel wording is fixed Hebrew text in Infrastructure** (`HebrewExcelLabels`), not a backend i18n system; the email subject stays as `PublicationClosedHandler` builds it until slice 3. |
| 7 | **Sheet 2 carries the car name and `{target} מתוך {picks}`, and no national ID, phone or transmission** (customer feedback, 18 October 2026; slice 4). Its `{target} מתוך {picks}` column was replaced by decision 8, and its car column became a sheet per car in decision 9. |
| 8 | **Sheet 2 numbers each student's slots `{position} מתוך {picks}` from Sunday morning to Friday evening, shows the target count as a number, and carries no rank** (customer feedback, 26 October 2026; slice 5). |
| 9 | **One request-detail sheet per car that has requests, after the teacher-wide summary**, named after the car (made safe and unique), ordered by car name, with the car's full name in row 1 and no car column; with no requests the file is the summary only (customer request, 1 November 2026; slice 6). |
| 10 | **Administrators also get one all-teachers file per Publication** next to the per-teacher files: `סיכום` stacks every Teacher's grid (by name, with a title row), then one sheet per car across all Teachers with a `מורה` column after the slot. Download only, no email or version (customer request, 1 November 2026; slice 7). |
| 11 | **Both files end with a `לא הגישו` sheet** of the active Students whose current Teacher has a Week Schedule in the Publication and who have no Submission in it: name, phone and the Student's current car (decision 5), plus `מורה` after the name in the all-teachers file; ordinal sort like the car sheets; one `כל התלמידים הגישו` row when nobody is missing, so the file's shape is the same every week; the name is reserved, so a car called `לא הגישו` becomes `לא הגישו (2)`. No national ID. The phone, dropped from the detail sheet in decision 7, is back here: there it was noise on every row of a Student being booked, here it is what the teacher needs to chase the Student (customer request, 5 December 2026; slice 8). |
