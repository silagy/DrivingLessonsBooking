# Task 4: The closed-week section

Part of [Who Submitted and How Much, After Close](README.md). Read the README's Decisions 4 to 7, intent §4.2, and the four design boards first.

**Branch:** `closed-week-submissions`. **Prerequisite:** Task 3 committed.
**Scope guard:**
- Create: `client\src\app\features\publications\ui\components\closed-week-students\closed-week-students.component.ts`, `.html`, `.scss`, `.spec.ts`
- Modify: `client\src\styles\_tokens.scss`, `client\src\app\features\publications\ui\pages\publications-dashboard\publications-dashboard.page.html` (+ `.ts` imports, `.scss` placement, `.spec.ts`), `client\public\i18n\he.json`, `en.json`

**Interfaces:**
- Consumes: the store signals and `selectClosedWeekTeacher` of Task 3; `TeacherOption`; `InitialsPipe`.
- Produces: `ClosedWeekStudentsComponent`, selector `app-closed-week-students`, inputs `students: ClosedWeekStudents | null`, `isLoading: boolean`, `errorKey: string | null`, `showTeacherFilter: boolean`, `teachers: TeacherOption[]`, `selectedTeacherId: string | null`, `dataAsOf: string`; output `teacherFiltered: string | null`.

Translation keys, under `publications.closedWeek`:

| Key | he | en |
|-----|----|----|
| `heading` | התלמידים השבוע | This week's students |
| `title` | התלמידים השבוע ({{count}}) | This week's students ({{count}}) |
| `summary` | {{notSubmitted}} לא הגישו, {{submitted}} הגישו · נכון ל-{{time}} | {{notSubmitted}} didn't submit, {{submitted}} submitted · as of {{time}} |
| `summaryWithoutFlexibility` | {{notSubmitted}} לא הגישו, {{submitted}} הגישו, מהם {{withoutFlexibility}} בלי גמישות · נכון ל-{{time}} | {{notSubmitted}} didn't submit, {{submitted}} submitted, {{withoutFlexibility}} with no flexibility · as of {{time}} |
| `teacherFilter` | מורה | Teacher |
| `allTeachers` | כל המורים | All teachers |
| `notSubmittedTitle` | לא הגישו ({{count}}) | Didn't submit ({{count}}) |
| `submittedTitle` | הגישו ({{count}}) | Submitted ({{count}}) |
| `noSlotRequests` | לא נשלחו שיעורים אפשריים | No possible lessons sent |
| `slotRequests` | שיעורים אפשריים | possible lessons |
| `requested` | מבוקשים | requested |
| `inactive` | לא פעיל | Inactive |
| `withoutFlexibility` | בלי גמישות | No flexibility |
| `withoutFlexibilityTitle` | ביקשו {{target}} שיעורים ונתנו רק {{slotRequests}} שיעורים אפשריים | Asked for {{target}} lessons and gave only {{slotRequests}} possible lessons |
| `whatsAppAria` | פתיחת צ׳אט בוואטסאפ עם {{name}} | Open a WhatsApp chat with {{name}} |
| `everyoneSubmitted` | כל התלמידים הגישו. | Every student submitted. |
| `empty` | אין תלמידים לשבוע הזה. | No students this week. |
| `loadFailed` | טעינת הרשימה נכשלה. רעננו את הדף. | Couldn't load the list. Refresh the page. |

Tokens, light / dark, in `_tokens.scss` next to the other tag tokens:

| Token | Light | Dark |
|-------|-------|------|
| `--app-tag-plum-bg` | `var(--p-plum-50)` | `#3A0F2E` |
| `--app-tag-plum-fg` | `var(--p-plum-700)` | `#FF8AD8` |
| `--app-tag-plum-border` | `var(--p-plum-100)` | `#5A1A47` |
| `--app-row-flagged-bg` | `#FFF5FB` | `#24101F` |

If the preset has no `plum-50` / `plum-100` / `plum-700`, use the design's hexes `#FCE7F6`, `#F3B8E1`, `#8A005F` in the token file (never in component SCSS).

- [ ] **Step 4.1: Write the failing component tests**

`closed-week-students.component.spec.ts`, rendering with the test Transloco setup the reminders spec uses:

```ts
it('shows the not-submitted group open and the submitted group folded')
// "לא הגישו (2)" heading with 2 rows; the fold button has aria-expanded="false" and no submitted rows

it('unfolds the submitted group on click')
// click → aria-expanded="true", submitted rows rendered with "{n} שיעורים אפשריים · {t} מבוקשים"

it('marks a student without flexibility')
// row with 2/2: has the "בלי גמישות" tag, its title text, and the flagged class; a 3/3 row has neither

it('marks an inactive submitted student')
// isActive false → "לא פעיל" tag

it('links the phone to WhatsApp only when there is a number')
// a[href="https://wa.me/972501234567"][target="_blank"][rel="noopener"] with aria-label naming the Student; no link for whatsAppUrl null

it('shows teacher sub-headings only when the filter is on all teachers for an administrator')
// showTeacherFilter true + selectedTeacherId null → h4 per group; selectedTeacherId 't1' → none; showTeacherFilter false → none, and no select

it('uses the short summary when nobody is without flexibility')

it('says everyone submitted when the not-submitted group is empty')

it('says there are no students when both groups are empty')

it('shows the load error as an alert')

it('emits null when all teachers is chosen')
```

- [ ] **Step 4.2: Run them to verify they fail**

Run: `... ng.js test --watch=false --include src/app/features/publications/ui/components/closed-week-students/closed-week-students.component.spec.ts`
Expected: FAIL, the component doesn't exist.

- [ ] **Step 4.3: Implement the component, keys and tokens**

- Structure and classes follow `StudentsWithoutSubmissionComponent` (`closed-week__` BEM block), with the boards as the visual reference: group headings `h3` with a plum dot (`--app-danger`) and a blue dot (`--app-brand`), Teacher sub-headings `h4` with the count, rows with initials (hidden below 640px), name, tags, phone, counts.
- The fold is a `<button type="button">` inside the `h3`, with `aria-expanded` and `aria-controls` pointing at the submitted list, a chevron rotated when open; `protected readonly expanded = signal(false)`.
- The WhatsApp link is a bare `<a>` with `<i class="pi pi-whatsapp" aria-hidden="true">`, 16px glyph, `--app-tag-green-fg`, a 28px hit area on desktop and 36px with negative block margin below 640px, `aria-label` from `whatsAppAria`.
- The flagged row uses `--app-row-flagged-bg`; the tag uses the plum tokens with `pi pi-lock`.
- Wrap the phone with `overflow-wrap: anywhere`, as the reminders list does.

- [ ] **Step 4.4: Wire it into the dashboard**

In `publications-dashboard.page.html`, at the end of `@case (PublicationState.closed)`, after the grid card:

```html
<app-closed-week-students
    class="dashboard__closed-week"
    [students]="store.closedWeekStudents()"
    [isLoading]="store.closedWeekIsLoading()"
    [errorKey]="store.closedWeekError()"
    [showTeacherFilter]="store.canChooseTeacher()"
    [teachers]="store.teachers()"
    [selectedTeacherId]="store.closedWeekTeacherId()"
    [dataAsOf]="store.dataAsOf()"
    (teacherFiltered)="store.selectClosedWeekTeacher($event)" />
```

Give `.dashboard__closed-week` the same placement rule as `.dashboard__reminders`. In the page spec, add: the section is rendered for a closed Publication and not for an open one.

- [ ] **Step 4.5: Run the client suite and build**

Run: `... ng.js test --watch=false`, then `... ng.js build --project client`.
Expected: all pass, including `translations.spec.ts` (key parity) and `source-text.spec.ts`; the build has no new budget warning (component style under 4 kB).

- [ ] **Step 4.6: Commit**

```bash
git add client/src/styles/_tokens.scss client/src/app/features/publications/ui client/public/i18n/he.json client/public/i18n/en.json
git commit -m "feat(publications): show who submitted and how much on a closed week"
```
