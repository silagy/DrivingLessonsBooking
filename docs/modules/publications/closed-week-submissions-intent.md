# Who Submitted and How Much, After Close - Intent

**Status:** Implemented on `closed-week-submissions`
**Date:** 5 December 2026
**Modules:** `module:publications`, `module:excel`

This document says **what** we want to achieve and **why**. It is not a plan: tasks and file lists come later, in a plan folder next to this file (`docs\modules\publications\closed-week-submissions-plan\`, the same format as the other slices).

## 1. Outcome

When a Publication is `Closed`, the Publication dashboard shows a list of the week's Students: for each one, whether they submitted and, if they did, how many Slot Requests they sent and how many lessons they asked for. Students who didn't submit stand out at the top, and a Student who left the teacher no room (one Slot Request for one lesson, or two for two) is marked **בלי גמישות**. An Administrator sees every Teacher's Students, grouped by Teacher; a Teacher-role User sees only their own. Each mobile phone has a small WhatsApp icon that opens a chat with the Student.

The teacher's Excel gains one more sheet, **לא הגישו**, listing the Teacher's Students who sent nothing that week. The all-teachers file gets the same sheet for the whole school, with a Teacher column.

## 2. Why

- Today the "haven't submitted" list ([WhatsApp reminders intent](whatsapp-reminders-intent.md), decision #27) is shown only while the Publication is `Open`. Once the window closes it disappears, exactly when the teacher sits down to build the week and wants to know who is missing.
- The teacher also wants to see **how much** each Student gave. A Student who sent one Slot Request for three lessons is as much of a problem as one who sent nothing: there is no room to schedule them. Today the only way to see that is to count rows per name across the car sheets.
- The Excel is what the teacher books from (requirements §9), and it reaches them by email at every close. A Student missing from every car sheet is invisible there: the teacher has to remember them. A sheet of Students who didn't submit puts them in the file the teacher already works from.

## 3. Scope

| # | Capability |
|---|------------|
| 1 | **Submissions per Student on a closed week**: on the Publication dashboard, while the Publication is `Closed`, a list of the week's Students, each with whether they submitted, their Slot Request count and their target count (§4.1 to §4.3) |
| 2 | **Not submitted first**: a "לא הגישו" group at the top, with a count; then a "הגישו" group, folded by default (§4.2) |
| 3 | **"בלי גמישות" mark**: a submitted Student whose Slot Requests equal their target, with a target of 1 or 2, is marked and tinted (§4.2) |
| 4 | **WhatsApp chat icon**: a small icon after each mobile phone opens an empty WhatsApp chat with the Student (§4.2) |
| 5 | **Same scoping as the dashboard**: school-wide with a teacher filter and Teacher sub-headings for an Administrator, one Teacher for a Teacher-role User (§4.4) |
| 6 | **"Not submitted" sheet in the teacher's Excel**: the Teacher's Students with no Submission in the Publication (§4.5) |
| 7 | **The same sheet in the all-teachers file**, with a Teacher column (§4.5) |
| 8 | **Docs record it**: requirements §6.4, §6.5, §9, a new decision in §11, and a slice row in the [Excel roadmap](../excel/README.md) |

### Non-goals

- **No change to the `Open` dashboard** (decision 1, §7). The "עוד לא שלחו" list and its WhatsApp buttons stay as they are, and the counts don't show there.
- **No separate download of the list** (decision 5, §7). The `לא הגישו` sheet covers the file, and the dashboard covers the counts.
- **No WhatsApp reminder on a closed week.** The link no longer accepts Submissions, so a prefilled "please submit" message would be wrong; reopening is the way to let a Student in. The closed list's WhatsApp icon opens an empty chat only (decision 7, §7).
- **No snapshot.** The list and the sheet are read from current data, like the rest of the dashboard and the Excel (Excel roadmap decision 2).
- No change to the car sheets, the summary sheet, the email subject or body, or the version number.
- No backend write, no domain event, no migration. This is a read (a query), a client section and a sheet in the generator.

## 4. Product behavior

### 4.1 Who is listed

The list holds one row per Student, built from two groups:

- **Submitted:** every Student with a Submission in this Publication, listed under the Teacher whose Week Schedule the Submission was made against. This is the same scope as the teacher's Excel and the dashboard counts (Excel roadmap decision 3), so the list agrees with the file. It includes a Student who has since become an Inactive Student or moved teacher: their requests are still in the file.
- **Not submitted:** every **active** Student whose **current** Teacher has a Week Schedule in the Publication and who has **no Submission** in it, under any Teacher. This is exactly the rule of the "עוד לא שלחו" list (whatsapp reminders intent §4.1), so a Student doesn't change group when the window closes.

So:

- A Student who submitted and then had **Change Teacher** applied appears once, as submitted, under the old Teacher (where their requests are).
- A Student added (by hand or by the Roster) after the window closed appears as not submitted. They really haven't, and the teacher may want to reopen for them.
- An Inactive Student who never submitted isn't listed.

### 4.2 What each row shows, and in what order

The section is titled **התלמידים השבוע ({total})**, with a summary line under it: `{n} לא הגישו, {m} הגישו, מהם {k} בלי גמישות · נכון ל-{time}`. With exactly one Student in a group the verb is singular (`1 לא הגיש`, `1 הגיש`, and `1 הגיש, בלי גמישות` when that one Student is marked), and a row's counts read `שיעור אפשרי אחד · מבוקש אחד` for one of one. It then holds two groups:

1. **לא הגישו ({n})**, always open. Each row: initials, full name, phone with the WhatsApp icon, and "לא נשלחו שיעורים אפשריים".
2. **הגישו ({m})**, a fold heading (a button with `aria-expanded` and a chevron), **folded by default**. Each row: initials, full name, an **לא פעיל** tag for an Inactive Student, phone with the WhatsApp icon, and `{Slot Requests} שיעורים אפשריים · {target} מבוקשים`.

| Field | Content | Example |
|-------|---------|---------|
| Student | Full name; the **לא פעיל** tag when the Student is now an Inactive Student (submitted group only, §4.1) | מתן אלטמן |
| Phone | The phone as entered, left-to-right | 050-1234567 |
| WhatsApp | A small icon after the phone, when the phone has a WhatsApp number (a mobile); opens `wa.me/{number}` in a new tab with no text | |
| Slot Requests | The number of Slot Requests in the Submission (שיעורים אפשריים, the student form's word, decision #26) | 8 |
| Requested lessons | The Submission's target count (מבוקשים) | 3 |

- **No Teacher name on rows.** For an Administrator with "all Teachers" selected, each group is split under Teacher sub-headings (name and count); with one Teacher selected, and for a Teacher-role User, there are no sub-headings.
- A `Double` is one Slot Request, so it counts once (requirements §8.1), the same as `{position} מתוך {picks}` on the car sheets.
- A Slot Request on a slot the Administrator marked Unavailable after the Student picked it still counts (Excel roadmap decision 4).
- Order: inside each group by Teacher name, then Student name, ordinal like the rest of the dashboard.
- **בלי גמישות.** A submitted Student whose Slot Requests equal their target **and** whose target is 1 or 2 (one slot for one lesson, two for two) left the teacher no room. The row gets a light plum tint and a plum **בלי גמישות** tag with a lock icon, titled "ביקשו {target} שיעורים ונתנו רק {picks} שיעורים אפשריים". This is the exact case of the customer feedback behind requirements decision #26. Three for three or more isn't marked: at that size the teacher has enough to work with. Slot Requests can't be below the target (requirements §7 validation), so "equal" is the minimum. The backend decides the mark (a Domain rule on the target count, sent as a flag with each submitted Student); the client only shows it. It is a mark only, not a filter or a separate group (decision 4, §7).
- **WhatsApp icon.** The number is the Student's existing WhatsApp number, the one the reminders list already gets from the backend (null for a landline, so no icon). It is muted green, 16px, with a 28px hit area on desktop and 36px on a phone that doesn't make the row taller. Its accessible name says whom it opens a chat with.

**States** (board "Section states"): loading (spinner); everyone submitted ("כל התלמידים הגישו." in place of the first group, the folded "הגישו" heading under it); no Students ("אין תלמידים לשבוע הזה."); load failed ("טעינת הרשימה נכשלה. רעננו את הדף.").

**Design:** canvas https://claude.ai/artifact/L8ac33RJ5d8qCFqSGeqvEX, boards "Dashboard (desktop) - Administrator, Closed, submitted unfolded", "Phone - Administrator", "Phone - Teacher-role User" and "Section states", approved 5 December 2026. It uses DriveCal's own tokens (`_tokens.scss`): plum for the "לא הגישו" dot and the בלי גמישות mark, blue for the "הגישו" dot.

### 4.3 When it shows

- Only while the Publication is `Closed`. After a reopen the Publication is `Open` again and the reminders list returns.
- Like the rest of the dashboard, the list reflects the page load (requirements decision #12).
- The list is part of the dashboard of the selected week, so an old closed week, reached through the week picker, shows its own list.

### 4.4 Who sees it

Same rule as the reminders list (whatsapp reminders intent §4.6):

- **Administrator:** every Teacher in the Publication, with a teacher filter (all Teachers by default, independent of the grid's teacher picker).
- **Teacher-role User:** their own Teacher's Students only. Asking for another Teacher's, even by URL, is refused like the rest of the dashboard (`MayReach`).
- A Teacher-role User already sees names and phones of their own Students who haven't submitted while the window is open (requirements §6.5 step 3). This adds the Students who did submit, with their counts: still their own Students only, still no national IDs, still no Students screen.

### 4.5 The Excel sheet

**Teacher's file.** One more sheet, after the car sheets, named **לא הגישו**:

| # | Header | Content | Example |
|---|--------|---------|---------|
| 1 | שם התלמיד/ה | Full name | מתן אלטמן |
| 2 | טלפון | The phone as entered | 050-1234567 |
| 3 | רכב | The Student's current car name | ג'ילי - 25443704 |

- The Students are the "not submitted" group of §4.1 for that Teacher: active, current Teacher is this Teacher, no Submission in the Publication.
- Order: by Student name, ordinal like the car sheets.
- Hebrew and right-to-left, wording fixed as constants in `NotSubmittedSheet`, as `RequestDetailSheet` does (Excel roadmap decisions 1 and 6).
- When every Student submitted, the sheet still exists, with one row saying so (`כל התלמידים הגישו`), so a teacher who looks for the sheet knows it isn't missing, and the file's shape is the same every week (decision 3, §7).
- No national ID on the sheet (decision 2, §7), as on the detail sheet.
- The phone comes back on this sheet even though the customer took it off the detail sheet (Excel roadmap decision 7): there it was noise on every row of a Student the teacher was booking; here it is the one thing the teacher needs to chase the Student.
- The file is generated on demand from current data, at download and at every close. A file downloaded mid-window therefore lists who hasn't submitted **yet**; the file emailed at close lists who didn't submit by the close.

**All-teachers file.** The same sheet, after its car sheets, with a **מורה** column after the name, ordered by Teacher name and then Student name, covering every Teacher with a Week Schedule in the Publication.

## 5. Documentation this will change

- `docs/requirements.md`:
  - §6.4: on a closed week, the dashboard lists every Student with their Slot Request and target counts, not-submitted first.
  - §6.5 step 3: the Teacher-role User also sees their own Students' counts on a closed week.
  - §9: a "Not Submitted" sheet in the teacher's file and in the All-Teachers File.
  - §11: a new decision #28.
- `docs/modules/excel/README.md`: slice 8 row and locked decision 11.
- `CONTEXT.md`: no new term. "Students who didn't submit" is plain language.

## 6. Success criteria

1. On a `Closed` Publication, an Administrator's list holds every Student with a Submission in it, under the Teacher whose Week Schedule it was made against, and every active Student without one whose current Teacher has a Week Schedule in it. No Student appears twice.
2. Each submitted Student shows the number of Slot Requests in their Submission (a `Double` counted once) and their target count; not-submitted Students are under "לא הגישו" with "לא נשלחו שיעורים אפשריים".
3. "לא הגישו" comes first and is open; "הגישו" is folded until clicked; inside each group rows are ordered by Teacher, then Student name, with Teacher sub-headings only for an Administrator viewing all Teachers.
4. A submitted Student with Slot Requests equal to a target of 1 or 2 carries the בלי גמישות tag and tint; 3 of 3 and anything with more Slot Requests than target doesn't; the summary line counts the marked Students.
5. A mobile phone has a WhatsApp icon that opens an empty chat with that number; a landline has none.
6. A Teacher-role User sees only their own Teacher's Students, and asking for another Teacher's is refused.
7. In `Draft`, `Published` and `Open` the section isn't shown; in `Open` the reminders list is unchanged.
8. The teacher's Excel has a `לא הגישו` sheet after the car sheets listing exactly that Teacher's not-submitted Students with name, phone and car; the emailed file at close carries it.
9. The all-teachers file has the same sheet with a `מורה` column, covering every Teacher in the Publication.
10. Nothing is written to the database when the list loads or a file is generated.
11. The section matches the approved boards at phone width, in Hebrew (RTL) and English, light and dark.

## 7. Decisions closed for planning

All decided on 5 December 2026: 1 to 5 on the intent, 4 revised and 6 to 9 added while the design was reviewed.

| # | Question | Decision |
|---|----------|----------|
| 1 | Should the `Open` dashboard also show the per-Student counts, or only the "עוד לא שלחו" list? | **Closed only.** While the window is open the job is chasing, and the reminders list does that. Showing counts there too is a small step later if the teacher asks for it |
| 2 | Which columns on the `לא הגישו` sheet? | **Name, phone, car.** National ID stays off, as on the detail sheet |
| 3 | When everyone submitted: an empty sheet, a sheet with one "everyone submitted" row, or no sheet? | **A sheet with one row** saying everyone submitted, so the file's shape is the same every week |
| 4 | Which submitted Students should stand out as restricting the teacher? | **Slot Requests equal to a target of 1 or 2**, with a plum **בלי גמישות** tag and row tint, no filter. First decided as a quiet mark below target plus two; on review the customer said three lessons is flexible and the quiet mark was dropped |
| 5 | Should the closed-week list be downloadable on its own (CSV or Excel)? | **No.** The `לא הגישו` sheet covers the file, and the dashboard covers the counts |
| 6 | How should the list be laid out? | **Two groups**: "לא הגישו" open, "הגישו" as a fold heading, folded by default. Rows like the reminders list (initials, name, phone), with an **לא פעיל** tag for an Inactive Student |
| 7 | Contact from the closed list? | **A small WhatsApp icon** after each mobile phone, opening an empty chat. It must not weigh on the row |
| 8 | How does an Administrator tell Teachers apart? | **Teacher sub-headings** (name and count) inside each group when all Teachers are shown; no Teacher name on rows |
| 9 | What does the section summarise? | `{n} לא הגישו, {m} הגישו, מהם {k} בלי גמישות`, with the data time |
