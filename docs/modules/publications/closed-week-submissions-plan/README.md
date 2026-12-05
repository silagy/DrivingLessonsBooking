# Who Submitted and How Much, After Close - Task Index

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Each task has its own file. Execute in order.

**Goal:**
- While a Publication is `Closed`, the dashboard shows a section under the week grid, **התלמידים השבוע**. It lists the week's Students in two groups, "לא הגישו" (open) and "הגישו" (folded by default). Each submitted Student shows their Slot Request count and target count.
- A Student whose Slot Requests equal a target of 1 or 2 is marked **בלי גמישות**. Each mobile phone has a small WhatsApp icon that opens an empty chat.
- The teacher's Excel and the all-teachers file gain a **לא הגישו** sheet after the car sheets.

**Architecture:**
- **Backend, list:** one new query, `ISubmissionQueries.FindSubmittedStudentsAsync(publicationId, teacherId?)`. The existing `IStudentQueries.FindWithoutSubmissionAsync` already gives the "not submitted" group. Two interactors put the groups together (not submitted first) and serve two read endpoints, split as for the reminders:
  - `GET api/publications/{id}/student-submissions?teacherId=` on `PublicationQueryController`, scoped with `MayReach`;
  - `GET api/publications/{id}/school-student-submissions` on the Administrator-only `PublicationSchoolQueryController`.
- **Backend, Excel:** `FindWithoutSubmissionAsync` gains the Student's car name. `ExcelGenerator` reads it and writes a new `NotSubmittedSheet`. The emailed file at close (`SendTeacherExcelEmailsConsumer` → `IExcelGenerator.GenerateAsync`) carries the sheet with no change of its own.
- **Client:** `PublicationsStore` loads the list while the Publication is `Closed`, holds the Administrator's teacher filter and builds grouped rows. A new `ClosedWeekStudentsComponent` renders the section in the dashboard's `Closed` case.
- Nothing is written: no command, no domain event, no migration.

**Tech Stack:** .NET (ASP.NET Core, EF Core, Npgsql), ClosedXML, MSTest + Shouldly + FakeItEasy, Angular 21 (standalone, zoneless, OnPush, signals), PrimeNG 21, Transloco, SCSS, Vitest under jsdom.

**Spec:** [Who Submitted and How Much, After Close - Intent](../closed-week-submissions-intent.md) (5 December 2026), decisions 1 to 9. Rules: `.claude\rules\code-style.md`, `ddd-architecture.md`, `domain-building-blocks.md`, `api-guidelines.md`, `domain-testing.md`, `client-architecture.md`, `client-state.md`, `client-primeng.md`, `client-i18n.md`.

Design: the canvas [DriveCal Closed Week Submissions](https://claude.ai/artifact/L8ac33RJ5d8qCFqSGeqvEX), approved 5 December 2026 (private until shared). Its boards:
- **Dashboard (desktop) - Administrator, Closed, submitted unfolded**: the section with all Teachers, sub-headings, the working teacher filter and fold;
- **Phone - Administrator**: "הגישו" folded;
- **Phone - Teacher-role User**: no filter, no sub-headings;
- **Section states**: loading, everyone submitted, no Students, load failed.

The design uses DriveCal's own tokens. Where it shows a hex value, the code uses the matching `--app-*` token; Task 4 adds the plum tag tokens it needs.

**Branch:** `closed-week-submissions`, from `origin/main` at `79f9b91` (no upstream set). The intent and this plan are committed on the branch before Task 1. Push and open the PR only when the user asks; it targets `main`, CI (`ci.yml`) runs on it, auto-merge is off, merge by hand with `--merge`.

## Task files - execute in order

| # | File | What it does |
|---|------|--------------|
| 0 | [task-00-baseline.md](task-00-baseline.md) | Build and run every suite; record the counts later tasks compare against |
| 1 | [task-01-student-submissions-api.md](task-01-student-submissions-api.md) | Submitted-Students query, two interactors, two endpoints, authorization test, API smoke |
| 2 | [task-02-not-submitted-sheet.md](task-02-not-submitted-sheet.md) | Car name on the not-submitted query; the `לא הגישו` sheet in both files |
| 3 | [task-03-closed-week-store.md](task-03-closed-week-store.md) | Client response, API calls, row model and grouping, store state |
| 4 | [task-04-closed-week-section.md](task-04-closed-week-section.md) | The section component, tokens, translation keys, dashboard wiring |
| 5 | [task-05-docs-and-verification.md](task-05-docs-and-verification.md) | Requirements and Excel roadmap, browser and Excel verification, full suites |

Tasks 1 and 2 are both backend and touch `StudentQueries.cs` in different methods; run them in order. Each task file is self-contained and ends with a verification and a commit. Do not start a task before its predecessor is committed.

## Current State

Backend:
- `IStudentQueries.FindWithoutSubmissionAsync(Guid publicationId, Guid? teacherId)` returns `null` for a missing Publication, else the active Students whose current Teacher has a Week Schedule in the Publication's week and who have no Submission in it, ordered by Teacher name, Student name, Student id. Items: `StudentId`, `StudentName`, `TeacherId`, `TeacherName`, `Phone`, `WhatsAppNumber` (from `PhoneNumber.ToWhatsAppNumber()`, `null` for a landline). It serves `/students-without-submission` and `/school-students-without-submission`.
- `Submission` has `PublicationId`, `StudentId`, `WeekScheduleId`, `TargetCount` (`TargetSessionCount`) and `SlotRequests`. A `Double` is one `SlotRequest`.
- `SubmissionQueries` has private helpers `PublicationSubmissions(publicationId)` and `TeacherSubmissions(publicationId, teacherId)` (scoped by the Week Schedule's Teacher). `DetailsOf` joins Teachers with `IgnoreQueryFilters([QueryFilters.TeacherNotDeleted])` and Cars with `IgnoreQueryFilters([QueryFilters.CarNotDeleted])`, so the Excel never drops a request (Excel roadmap decisions 3 and 5).
- `ExcelGenerator(IPublicationRepository, IWeekScheduleQueries, ISubmissionQueries)` writes `SummarySheet`, then the car sheets named by `CarSheetNames.For`, whose `ReservedNames` are `[SummarySheet.Name, "History"]`. `ExcelGeneratorTest` and `ExcelTypographyTest` construct it directly.
- `ControllerAuthorizationTest` pins every endpoint's policy by `Controller.Action` name.
- There are no database-level query tests. Interactor tests fake `I*Queries`; EF queries are checked by an API smoke.

Client:
- `PublicationsStore` loads `remindersResource` only while `Open` (school list for an Administrator, own list for a Teacher), with `reminderTeacherIdState` as a `linkedSignal` reset per Publication. `dataAsOf()` gives the page-load time.
- `whatsAppChatUrl(number, message)` in `domain\whatsapp-reminder.ts` builds `https://wa.me/{number}?text=...`.
- `StudentsWithoutSubmissionComponent` is the pattern for the new section: inputs from the store, an output for the filter, `reminders__` BEM classes, a phone breakpoint at 639px.
- The dashboard's `@case (PublicationState.closed)` holds the closed notice and the grid card.
- `_tokens.scss` has `--app-danger` (plum) and tag tokens for sky, ocean and green, none for plum.

## Decisions

| # | Decision |
|---|----------|
| 1 | **One flat list, two groups on the client.** Each item carries `TargetCount`; `null` means "not submitted". The interactor returns the not-submitted items first, then the submitted ones, each already ordered by Teacher name, Teacher id, Student name, Student id in its query (Teacher id added by the review fix, so two Teachers who share a name never interleave). The client splits by `targetCount === null` and keeps the order. |
| 2 | **Submitted Students sit under the Week Schedule's Teacher** (intent §4.1), including a deleted Teacher and Inactive Students, exactly as `DetailsOf` scopes the Excel. Not-submitted Students come from `FindWithoutSubmissionAsync` unchanged. |
| 3 | **Two endpoints, one pair of queries**, the same split and errors as the reminders: a missing Publication is 404, another Teacher's list is 404, a Teacher-role User on the school list is 403. The backend doesn't check the Publication's state; showing the list only while `Closed` is the client's job. |
| 4 | **"בלי גמישות" is decided in the backend** (CLAUDE.md rule 12): `TargetSessionCount.LeavesNoFlexibilityWith(pickCount)` is true when the target is 1 or 2 and the Slot Requests equal it. `SubmissionQueries.FindSubmittedStudentsAsync` sets `IsWithoutFlexibility` on each submitted item; a not-submitted item carries `false`. The client reads the flag for the row and the summary count and never re-derives it from the two counts. (First planned on the client; moved by the whole-branch review's fix pass.) |
| 5 | **The WhatsApp icon is a link**: `<a [href]="https://wa.me/{whatsAppNumber}" target="_blank" rel="noopener">` with `pi pi-whatsapp`, no text parameter. No icon when `whatsAppNumber` is `null`. |
| 6 | **Grouping by Teacher is client-side**, by `teacherId` in order of first appearance (a `Map`), so a group's `track` key never repeats even if rows of one Teacher are not adjacent. Teacher sub-headings show only for an Administrator with the filter on all Teachers. The filter is independent of the page's teacher picker and of the reminders filter, and resets per Publication. |
| 7 | **"הגישו" folds in the component** (a local `signal(false)` for expanded): UI state, not store state. It starts folded for every viewer. |
| 8 | **The `לא הגישו` sheet re-sorts ordinally** (Teacher name, then Student name, then Student id) like the car sheets, because the query orders by database collation. Header on row 1, rows from row 2; when nobody is missing, row 2 says `כל התלמידים הגישו`. Its name is reserved in `CarSheetNames`, so a car with that name gets `לא הגישו (2)`. |
| 9 | **The car on the sheet is the Student's current roster car**, a soft-deleted car included (Excel roadmap decision 5). |

**To confirm:** none.

## Global Constraints

- **Backend:**
  - Raw `Guid` only at the controller, the interactor's `ExecuteAsync` and the `I*Queries` boundary.
  - No comments; tests use `//given //when //then`.
  - Student names and phones are PII: never logged.
  - Excel wording is fixed Hebrew in Infrastructure (Excel roadmap decision 6).
- **Client:**
  - Standalone, OnPush, signals; stores expose readonly signals and components never subscribe; no new dependency.
  - Every new user-visible string is a Transloco key in both `client\public\i18n\he.json` and `en.json`.
  - No en dash, em dash or ellipsis character in source or translations (`source-text.spec.ts`, `translations.spec.ts`).
  - Logical CSS properties; tokens only, no hex in component SCSS; no `!important`.
  - Component style budget: 4 kB warning, 8 kB error.
- **Phone rules:** below 640px, no horizontal page scroll at 360px and 390px; body text ≥ 13px; tap targets ≥ 44px except the inline WhatsApp icon (36px hit area, intent §4.2); nothing `nowrap` except buttons and tags; phones in `<bdi dir="ltr">`.
- **Commands:**
  - Backend, from the repo root: `dotnet build`, `dotnet test`.
  - Client, from `client\` in PowerShell, with the local CLI: `& "C:\Program Files\nodejs\node.exe" node_modules\@angular\cli\bin\ng.js test --watch=false` and `... ng.js build --project client`. One spec: add `--include src/app/<path>.spec.ts`.
  - If `client\node_modules` is missing: `& "C:\Users\AdiSilagy\AppData\Roaming\nvm\v22.6.0\node.exe" "C:\Users\AdiSilagy\AppData\Roaming\nvm\v22.6.0\node_modules\npm\bin\npm-cli.js" ci` from `client\`.
- **Dev servers:**
  - The API runs against the compose Postgres (`drivinglessonsbooking-postgres-1`), never `dl-postgres`. Port 5080 is reserved by Windows here: smoke on 5480.
  - Hebrew request bodies go in files, passed as relative `@paths`.
  - Before measuring in the browser pane, `await document.fonts.ready`. Prefer `javascript_tool` over screenshots.
- **Commits:** stage by explicit path, never `git add -A`.

## Naming contract

| Name | Kind | Task |
|------|------|------|
| `ItemForFindStudentSubmissionsResponse { Guid StudentId; string StudentName; Guid TeacherId; string TeacherName; string Phone; string? WhatsAppNumber; bool IsActive; int SlotRequestCount; int? TargetCount; bool IsWithoutFlexibility }` | Application DTO, `Queries\FindStudentSubmissions\` | 1, review fix |
| `TargetSessionCount.LeavesNoFlexibilityWith(int pickCount): bool` | Domain value object | review fix |
| `ISubmissionQueries.FindSubmittedStudentsAsync(Guid publicationId, Guid? teacherId): Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>>` | Query | 1 |
| `FindStudentSubmissionsInteractor.ExecuteAsync(Guid publicationId, Guid teacherId)` | Interactor | 1 |
| `FindSchoolStudentSubmissionsInteractor.ExecuteAsync(Guid publicationId)` | Interactor | 1 |
| `PublicationQueryController.FindStudentSubmissions`, `GET {id}/student-submissions?teacherId=` | Endpoint | 1 |
| `PublicationSchoolQueryController.FindSchoolStudentSubmissions`, `GET {id}/school-student-submissions` | Endpoint | 1 |
| `ItemForFindStudentsWithoutSubmissionResponse.CarName` (`string`) | Added property | 2 |
| `NotSubmittedSheet.Name = "לא הגישו"`, `AddTo(workbook, students)`, `AddWithTeacherTo(workbook, students)` | Infrastructure | 2 |
| `ExcelGenerator(IPublicationRepository, IWeekScheduleQueries, ISubmissionQueries, IStudentQueries)` | Constructor | 2 |
| `ItemForFindStudentSubmissionsResponse` (`studentId`, `studentName`, `teacherId`, `teacherName`, `phone`, `whatsAppNumber`, `isActive`, `slotRequestCount`, `targetCount: number \| null`, `isWithoutFlexibility`) | Client type | 3, review fix |
| `PublicationsApiService.findStudentSubmissions(id, teacherId)`, `findSchoolStudentSubmissions(id)` | Client API | 3 |
| `whatsAppChatOnlyUrl(whatsAppNumber): string` | Client domain, `domain\whatsapp-reminder.ts` | 3 |
| `StudentSubmission`, `StudentSubmissionRow`, `TeacherStudentGroup`, `ClosedWeekStudents`, `closedWeekStudentsOf` | Client domain, `domain\closed-week-students.ts` | 3 |
| `PublicationsStore.closedWeekStudents`, `closedWeekTeacherId`, `closedWeekIsLoading`, `closedWeekError`, `selectClosedWeekTeacher(id \| null)` | Store | 3 |
| `ClosedWeekStudentsComponent` (`app-closed-week-students`) | Client component | 4 |
| `publications.closedWeek.*` | Translation keys | 4 |
| `--app-tag-plum-bg`, `--app-tag-plum-fg`, `--app-tag-plum-border`, `--app-row-flagged-bg` | Tokens | 4 |

## Review Focus

1. **A Student who submitted and then had Change Teacher applied, or became an Inactive Student.** Expected: once, in "הגישו", under the Teacher whose Week Schedule the Submission was made against, with `לא פעיל` when inactive; never in "לא הגישו". Task 1 smoke step 1.6 and Task 4 `marks an inactive submitted Student`.
2. **A Student with exactly 2 of 2, 1 of 1, 3 of 3 and 3 of 2.** Expected: only the first two are marked and counted in the summary. `TargetSessionCountTest` (the review fix moved the Task 3 `isWithoutFlexibility` table to the Domain).
3. **A car named `לא הגישו`, or a Teacher whose Students all submitted.** Expected: the car sheet becomes `לא הגישו (2)`; the sheet still exists with `כל התלמידים הגישו`. Task 2 tests.
4. **A Teacher-role User asking for the school list or another Teacher's list.** Expected: 403 and 404. Task 1 `Other_Teachers_List_Is_Not_Found` and `ControllerAuthorizationTest`.
5. **A long Hebrew name with the tag and the WhatsApp icon at 360px.** Expected: name wraps, icon stays beside the phone, no sideways scroll. Task 5 step 5.4.

## File Structure

| File | Change | Task |
|------|--------|------|
| `src\DrivingLessons.Application\Queries\FindStudentSubmissions\*` | Response, two interactors | 1 |
| `src\DrivingLessons.Application\Queries\ISubmissionQueries.cs`, `Infrastructure\EntityFramework\Queries\SubmissionQueries.cs` | `FindSubmittedStudentsAsync` | 1 |
| `src\DrivingLessons.Application\DependencyInjection.cs` | Two registrations | 1 |
| `src\DrivingLessons.Presentation.Web\Controllers\Publication\PublicationQueryController.cs`, `PublicationSchoolQueryController.cs` | One endpoint each | 1 |
| `tests\DrivingLessons.Application.Test\Queries\FindStudentSubmissionsInteractorTest.cs`, `FindSchoolStudentSubmissionsInteractorTest.cs` | New | 1 |
| `tests\DrivingLessons.Application.Test\Auth\ControllerAuthorizationTest.cs` | Two endpoint names | 1 |
| `src\DrivingLessons.Application\Queries\FindStudentsWithoutSubmission\ItemForFindStudentsWithoutSubmissionResponse.cs`, `StudentQueries.cs` | `CarName` | 2 |
| `src\DrivingLessons.Infrastructure\Excel\NotSubmittedSheet.cs` | New | 2 |
| `src\DrivingLessons.Infrastructure\Excel\ExcelGenerator.cs`, `CarSheetNames.cs` | The sheet; reserved name | 2 |
| `tests\DrivingLessons.Application.Test\Excel\ExcelGeneratorTest.cs`, `ExcelTypographyTest.cs`, `CarSheetNamesTest.cs` | Constructor, new tests | 2 |
| `client\src\app\features\publications\data\item-for-find-student-submissions.response.ts`, `publications-api.service.ts` | Type, two calls | 3 |
| `client\src\app\features\publications\domain\closed-week-students.ts` + `.spec.ts`, `whatsapp-reminder.ts` + `.spec.ts` | New; `whatsAppChatOnlyUrl` | 3 |
| `client\src\app\features\publications\state\publications.store.ts` + `.spec.ts` | Resource, filter, grouped rows | 3 |
| `client\src\styles\_tokens.scss` | Plum tag and flagged row tokens, light and dark | 4 |
| `client\src\app\features\publications\ui\components\closed-week-students\*` | New component + spec | 4 |
| `client\src\app\features\publications\ui\pages\publications-dashboard\*` | Section in the `Closed` case | 4 |
| `client\public\i18n\he.json`, `en.json` | `publications.closedWeek.*` | 4 |
| `docs\requirements.md`, `docs\modules\excel\README.md`, the intent, this README | §6.4, §6.5, §9, §11 #28; slice 8, decision 11; status; Manual verification | 5 |

## Out of scope

- Any change to the `Open` dashboard or the reminders list (intent decision 1).
- A separate download of the list (intent decision 5).
- A prefilled WhatsApp message on a closed week (intent non-goals).
- Snapshots, writes, migrations.

## Manual verification

Task 5, 5 December 2026, against the running app (API on port 5480, the client dev server proxied to it, the compose Postgres) in the built-in browser. Publication `8c1e95c9` (week 2026-10-25) is `Closed`, with 3 Submissions across 2 Teachers and 52 Students not submitted, school-wide, across 2 Teachers (3 Teachers in all). The dev data holds real-looking names and phones, so the walk-through compared through the DOM and the API and recorded counts only. Test variations, all reverted afterwards: the Publication's state set by SQL to `Open` and then `Published` for step 6 (back to `Closed`), the one 1-of-1 Student renamed to a 40-character Hebrew name for step 5.4 (the original name restored, compared byte for byte), and Task 2's smoke Teacher-role User restored with a temporary password (soft-deleted again after; its old token then got 401).

| # | Check | Result |
|---|-------|--------|
| 1 | Administrator, Hebrew: the section against `school-student-submissions` | "התלמידים השבוע (55)"; "לא הגישו (52)" open with 52 rows = the 52 `targetCount: null` items, same order, names, phones; "הגישו (3)" folded (`aria-expanded="false"`, no rows rendered) |
| 1 | Unfold "הגישו" | 3 rows = the 3 submitted items, same order; counts `3 · 1`, `3 · 1`, `1 · 1`; only the 1-of-1 row has the tag (lock icon, `title` "ביקשו 1 שיעורים ונתנו רק 1 שיעורים אפשריים") and the tint (`#FFF5FB`); chevron rotated |
| 1 | Summary line | "52 לא הגישו, 3 הגישו, מהם 1 בלי גמישות · נכון ל-..." (1 = the API's items with slot requests equal to a target ≤ 2) |
| 1 | Sub-headings | 4: 2 Teachers under "לא הגישו", 2 under "הגישו" |
| 2 | Filter to one Teacher | 23 + 2 rows, no sub-headings, summary "23 לא הגישו, 2 הגישו · ..." (no "מהם" part with 0 marked) |
| 2 | Back to all Teachers | 52 + 3 rows, 4 sub-headings again; the network log has one `school-student-submissions` request from the page for the whole check (the other entries were the check's own fetches) |
| 3 | WhatsApp links | 55 links, each `https://wa.me/{whatsAppNumber}` with no text, `target="_blank" rel="noopener"`, matching the API row by row. Every phone in this week is a mobile, so the "no link for `null`" case was not seen in the browser (it is covered by the component spec) |
| 4 | Teacher-role User (smoke User, linked to the Teacher with 29 missing and 0 submitted) | 29 rows = own API list, same order and hrefs; "לא הגישו (29)", "הגישו (0)"; no filter, no sub-headings; the page called `student-submissions?teacherId=`; the school endpoint 403, another Teacher's list 404 |
| 5 | English UI, dark scheme | no Hebrew left in the section apart from names: "This week's students (55)", "55 didn't submit..." summary, "Didn't submit (52)", "No possible lessons sent", "Submitted (3)", "N possible lessons · N requested", "No flexibility", tag title "Asked for 1 lessons and gave only 1 possible lessons", "Teacher" / "All teachers", aria "Open a WhatsApp chat with {name}". Dark tag `#FF8AD8` on `#3A0F2E` (7.7:1), flagged row `#24101F` |
| 6 | Draft week (2026-09-27) | no section, no reminders list |
| 6 | Same Publication set to `Open` | no section; the reminders list "עוד לא שלחו (52)" with 52 `wa.me/{number}?text=` buttons matching `school-students-without-submission`, as before this branch |
| 6 | Same Publication set to `Published` | no section, no reminders list |
| 7 | Writes | `pg_stat_user_tables` insert+update+delete total 15 before and 15 after two page loads (and four list fetches) and three Excel downloads, before any test variation |
| 8 | Excel, teacher (23 missing) | 3 sheets, the last `לא הגישו`, right-to-left; header שם התלמיד/ה, טלפון, רכב; 23 rows = the API; car filled on every row |
| 8 | Excel, school | 4 sheets, the last `לא הגישו`; header שם התלמיד/ה, מורה, טלפון, רכב; 52 rows = the API; car filled |
| 8 | Excel, the Teacher whose Students all submitted | last sheet `לא הגישו` with the header and one `כל התלמידים הגישו` row |

Phone measurement on `/publications?week=2026-10-25`, Administrator, "הגישו" unfolded, with the 40-character name on the 1-of-1 Student:

| Width | Lang | Scheme | `scrollWidth` | `pageOverflows` | `clippedAtInlineEdge` | `shortTargets` | `smallText` | WhatsApp hit area | Stress row |
|-------|------|--------|---------------|-----------------|-----------------------|----------------|-------------|-------------------|------------|
| 390 | he | light | 390 | false | [] | [] | tag 12px | 55 links, 36px, on their rows | name 1 line, tag, phone and icon inside the row, tinted |
| 390 | en | dark | 390 | false | [] | [] | tag 12px | 55, 36px | name 1 line, inside, tinted |
| 360 | he | light | 360 | false | [] | [] | tag 12px | 55, 36px | name 2 lines, inside (145px row: name, phone, counts, tag stacked) |
| 360 | en | dark | 360 | false | [] | [] | tag 12px | 55, 36px | name 2 lines, inside |

Teacher-role User at 360 he: `scrollWidth` 360, nothing clipped, no short targets, no text under 13px, 29 WhatsApp links at 36px on their rows. The teacher filter is a 44px control (its inner combobox is 42px inside the 1px border). The only text under 13px is the tag text (12px), which is what the boards draw and what the app's other tags use; body text is 13px and up.

Code fix made by this task: none.

Not verified / differs from the design:
- Task 4 cut three things to keep the component under the 4 kB style budget: the "everyone submitted" box has no check-mark circle (bold text in the muted box); the loading spinner sits in the same muted 110px box as the empty states, not a bare 180px area; the fold chevron is the text colour, not the boards' deep blue (`#003293`).
- Small differences measured at 1024px against the "Dashboard (desktop)" board: name and phone at the app's 16px body size (the board draws 14px); the בלי גמישות tag at 12px with `1px 8px` padding (the board: 12.5px, `2px 10px`), as it shares the לא פעיל tag's class; the summary at 13px (13.5px); Teacher sub-headings bold and in the text colour (the board: semibold, `#3A3D44`); counts numbers bold (semibold), no longer bold since the review fix pass (see below); the teacher filter is the app's standard select, 42px tall (36px); the WhatsApp icon in `--app-tag-green-fg` (`#15803D`, 5:1 on white) rather than the board's `#1E8E4E`. Card, dots, avatars, row spacing, contact and counts columns, the tag colours, the row tint, the sub-heading panel and the fold button match.
- The landline case (no WhatsApp link) and an Inactive Student's לא פעיל tag: no such Student in this week's data, and no data was changed for them; both are covered by the component spec.
- The load-failed and no-Students states were not produced in the browser; the component spec covers them.
- Opening a `wa.me` link: the dev phones may belong to real people, so no link was opened; the hrefs were compared with the API.
- Screenshots: every check is a DOM, API or database measurement.
- The emailed file at close was not sent (email is disabled in development); it is built by the same `ExcelGenerator` as the download.

Suites (step 5.5), against Task 0: Domain.Test 381 (381), Application.Test 587 (570, +17), client 804 tests in 101 files (769 in 99, +35 and +2), all passing; `build --project client` passes with only the two known budget warnings.

## Whole-branch review and fix pass

A whole-branch review (5 December 2026) said "merge with fixes", with no critical issues. The user said "Fix it". The fix pass, one commit each:

| # | Finding | Fix |
|---|---------|-----|
| 1 | The בלי גמישות rule was decided on the client, against CLAUDE.md rule 12 | `TargetSessionCount.LeavesNoFlexibilityWith(pickCount)` in the Domain (`TargetSessionCountTest`, 1/1 and 2/2 true; 3/3, 3/2 and 8/3 false); `IsWithoutFlexibility` on `ItemForFindStudentSubmissionsResponse`, set in `SubmissionQueries.FindSubmittedStudentsAsync`, `false` for not-submitted items; the client reads the flag (Decision 4) |
| 2 | Plural-only keys and sentence fragments: a 1-of-1 row read "1 שיעורים אפשריים · 1 מבוקשים", the tooltip "ביקשו 1 שיעורים ונתנו רק 1 שיעורים אפשריים", the summary "1 לא הגישו" | Whole-phrase keys carrying the number (`slotRequestCount`, `requestedCount`, `withoutFlexibilityTitle`) with `...One` variants selected in code; the summary picks one of four variants by whether each group holds exactly one Student (`summary`, `summaryNotSubmittedOne`, `summarySubmittedOne`, `summaryBothOne`, and the same four under `summaryWithoutFlexibility`). The counts numbers lost their bold, which would have needed `innerHTML`. The group headings ("לא הגישו (1)") and the title keep their parenthesised counts, which read correctly for one |
| 3 | Two Teachers who share a name could interleave and split into two groups with the same `track` key | Both queries order by Teacher name, Teacher id, Student name, Student id; `closedWeekStudentsOf` groups by `teacherId` with a `Map` in order of first appearance (Decisions 1 and 6) |
| 4 | Docs drift | Intent §4.5 names `NotSubmittedSheet`'s constants; Manual verification names `--app-tag-green-fg`; this section |

Left as they are, as the review allowed: Task 4's three visual cuts, ordinal ordering on the page, "הגישו (0)" still shown, the empty-section placeholder, the preset plum colours, and refactors.

Verification of the fix pass: Domain.Test 386 (381, +5 data rows), Application.Test 588 (587, +1), client 804 tests in 101 files (804: the six-row client `isWithoutFlexibility` table moved to the Domain, and five component and domain tests were added); `build --project client` with only the two known budget warnings. API smoke on port 5480 against the compose Postgres, Publication `8c1e95c9` (week 2026-10-25, `Closed`): `school-student-submissions` gives 55 items (52 not submitted, 3 submitted); exactly 1 has `isWithoutFlexibility: true`, the 1-of-1 Student; the two 3-of-1 Students and every not-submitted item are `false`; each Teacher forms one block in each group; the three per-Teacher lists give 25, 29 and 1 items with 0, 0 and 1 flagged. No data was changed. Not done: the DOM check in the built-in browser. The pane had no session, and this pass did not sign in to the app; the component spec checks the same Hebrew and English row and summary text against the real `he.json` and `en.json`.
