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
| 1 | **One flat list, two groups on the client.** Each item carries `TargetCount`; `null` means "not submitted". The interactor returns the not-submitted items first, then the submitted ones, each already ordered by Teacher name, Student name, Student id in its query. The client splits by `targetCount === null` and keeps the order. |
| 2 | **Submitted Students sit under the Week Schedule's Teacher** (intent §4.1), including a deleted Teacher and Inactive Students, exactly as `DetailsOf` scopes the Excel. Not-submitted Students come from `FindWithoutSubmissionAsync` unchanged. |
| 3 | **Two endpoints, one pair of queries**, the same split and errors as the reminders: a missing Publication is 404, another Teacher's list is 404, a Teacher-role User on the school list is 403. The backend doesn't check the Publication's state; showing the list only while `Closed` is the client's job. |
| 4 | **"בלי גמישות" is computed on the client** from the two counts: `targetCount !== null && targetCount <= 2 && slotRequestCount === targetCount`. It is presentation of two numbers the API already returns, not a business rule with a transition. |
| 5 | **The WhatsApp icon is a link**: `<a [href]="https://wa.me/{whatsAppNumber}" target="_blank" rel="noopener">` with `pi pi-whatsapp`, no text parameter. No icon when `whatsAppNumber` is `null`. |
| 6 | **Grouping by Teacher is client-side.** Teacher sub-headings show only for an Administrator with the filter on all Teachers. The filter is independent of the page's teacher picker and of the reminders filter, and resets per Publication. |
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
| `ItemForFindStudentSubmissionsResponse { Guid StudentId; string StudentName; Guid TeacherId; string TeacherName; string Phone; string? WhatsAppNumber; bool IsActive; int SlotRequestCount; int? TargetCount }` | Application DTO, `Queries\FindStudentSubmissions\` | 1 |
| `ISubmissionQueries.FindSubmittedStudentsAsync(Guid publicationId, Guid? teacherId): Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>>` | Query | 1 |
| `FindStudentSubmissionsInteractor.ExecuteAsync(Guid publicationId, Guid teacherId)` | Interactor | 1 |
| `FindSchoolStudentSubmissionsInteractor.ExecuteAsync(Guid publicationId)` | Interactor | 1 |
| `PublicationQueryController.FindStudentSubmissions`, `GET {id}/student-submissions?teacherId=` | Endpoint | 1 |
| `PublicationSchoolQueryController.FindSchoolStudentSubmissions`, `GET {id}/school-student-submissions` | Endpoint | 1 |
| `ItemForFindStudentsWithoutSubmissionResponse.CarName` (`string`) | Added property | 2 |
| `NotSubmittedSheet.Name = "לא הגישו"`, `AddTo(workbook, students)`, `AddWithTeacherTo(workbook, students)` | Infrastructure | 2 |
| `ExcelGenerator(IPublicationRepository, IWeekScheduleQueries, ISubmissionQueries, IStudentQueries)` | Constructor | 2 |
| `ItemForFindStudentSubmissionsResponse` (`studentId`, `studentName`, `teacherId`, `teacherName`, `phone`, `whatsAppNumber`, `isActive`, `slotRequestCount`, `targetCount: number \| null`) | Client type | 3 |
| `PublicationsApiService.findStudentSubmissions(id, teacherId)`, `findSchoolStudentSubmissions(id)` | Client API | 3 |
| `whatsAppChatOnlyUrl(whatsAppNumber): string` | Client domain, `domain\whatsapp-reminder.ts` | 3 |
| `StudentSubmissionRow`, `TeacherStudentGroup`, `ClosedWeekStudents`, `isWithoutFlexibility`, `closedWeekStudentsOf` | Client domain, `domain\closed-week-students.ts` | 3 |
| `PublicationsStore.closedWeekStudents`, `closedWeekTeacherId`, `closedWeekIsLoading`, `closedWeekError`, `selectClosedWeekTeacher(id \| null)` | Store | 3 |
| `ClosedWeekStudentsComponent` (`app-closed-week-students`) | Client component | 4 |
| `publications.closedWeek.*` | Translation keys | 4 |
| `--app-tag-plum-bg`, `--app-tag-plum-fg`, `--app-tag-plum-border`, `--app-row-flagged-bg` | Tokens | 4 |

## Review Focus

1. **A Student who submitted and then had Change Teacher applied, or became an Inactive Student.** Expected: once, in "הגישו", under the Teacher whose Week Schedule the Submission was made against, with `לא פעיל` when inactive; never in "לא הגישו". Task 1 smoke step 1.6 and Task 4 `marks an inactive submitted Student`.
2. **A Student with exactly 2 of 2, 1 of 1, 3 of 3 and 3 of 2.** Expected: only the first two are marked and counted in the summary. Task 3 `isWithoutFlexibility` table.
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

Filled in by Task 5.
