# Task 5: Docs and verification

Part of [Who Submitted and How Much, After Close](README.md). Read intent §5 and §6 first.

**Branch:** `closed-week-submissions`. **Prerequisite:** Task 4 committed.
**Scope guard:**
- Modify: `docs\requirements.md`, `docs\modules\excel\README.md`, `docs\modules\publications\closed-week-submissions-intent.md` (status line), this plan's `README.md` (Manual verification)
- Code: only a fix this verification proves necessary, with its test, in its own commit.

- [ ] **Step 5.1: Update the requirements**

- §6.4: on a closed week the dashboard lists the week's Students in two groups, "לא הגישו" first and "הגישו" folded, with Slot Request and target counts, the בלי גמישות mark (Slot Requests equal to a target of 1 or 2) and a WhatsApp chat icon.
- §6.5 step 3: a Teacher-role User also sees their own Students' counts on a closed week.
- §9: a `לא הגישו` sheet after the car sheets (name, phone, car; `כל התלמידים הגישו` when empty) in the teacher's file, and with a `מורה` column in the All-Teachers File.
- §11: decision #28, one row: the closed-week list and the sheet, why (intent §2), and the בלי גמישות rule tied to decision #26.

- [ ] **Step 5.2: Update the Excel roadmap**

`docs\modules\excel\README.md`: slice 8 row, "Not submitted sheet ([intent](../publications/closed-week-submissions-intent.md) · [plan](../publications/closed-week-submissions-plan/README.md))", content per intent §4.5, issues "none (customer request, 5 December 2026)". Locked decision 11: the sheet, its columns, the reserved name, why the phone is back (intent §4.5).

Set the intent's **Status** to "Implemented on `closed-week-submissions`".

- [ ] **Step 5.3: Walk through the boards in the running app**

API on 5480 against the compose Postgres, the client dev server proxied to it, the built-in browser. Use a `Closed` Publication with Submissions. Compare through the DOM and the API, and record counts only: the dev data holds real-looking names and phones.

1. Administrator, Hebrew: group counts and rows equal the `school-student-submissions` items; "הגישו" folded; after unfolding, every 1/1 and 2/2 row has the tag and tint and no other row does; the summary's count matches.
2. Filter to one Teacher and back: no sub-headings, then sub-headings again; no new request in the network log.
3. Every `wa.me` href equals `https://wa.me/{whatsAppNumber}` from the API; rows with `null` have no link. Don't open the links: the numbers may belong to real people.
4. Teacher-role User (the smoke User from the reminders work, restored with a temporary password and soft-deleted again after): own Students only, no filter, no sub-headings; the school endpoint 403.
5. English UI and dark scheme: every section string translated.
6. Draft, Published and Open weeks: no section; Open still shows the reminders list unchanged.
7. Writes: `pg_stat_user_tables` insert+update+delete total is the same before and after two loads and two Excel downloads.
8. The Excel (teacher and school) matches Task 2 step 2.6 for this Publication.

- [ ] **Step 5.4: Measure at phone width**

On `/publications?week=<closed week>`, Administrator, at 390 and 360, Hebrew light and English dark, with one Student temporarily renamed to a 40-character Hebrew name who is 2/2 (restore after). `await document.fonts.ready`, then record per run: `scrollWidth`, whether the page overflows, elements clipped at the inline edge, tap targets under 44px other than the WhatsApp icons (which must be ≥ 36px), text under 13px, and whether the long-name row keeps its tag, phone and icon inside the row. Then the Teacher-role User at 360 Hebrew.

- [ ] **Step 5.5: Run every suite**

Run: `dotnet test`, the client `test --watch=false` and `build --project client`.
Expected: all pass; record the counts against Task 0.

- [ ] **Step 5.6: Record the results and commit**

Fill this plan README's **Manual verification** with a table per step (as the WhatsApp reminders plan did), the phone measurements, any code fix and what was not verified.

```bash
git add docs/requirements.md docs/modules/excel/README.md docs/modules/publications/closed-week-submissions-intent.md docs/modules/publications/closed-week-submissions-plan/README.md
git commit -m "docs(publications): record the closed-week list and the לא הגישו sheet, with verification"
```

Push and open the PR only when the user asks.
