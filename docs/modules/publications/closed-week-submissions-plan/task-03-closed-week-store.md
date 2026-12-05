# Task 3: The closed-week list in the store

Part of [Who Submitted and How Much, After Close](README.md). Read the README's Current State and Decisions 1, 4 to 6 first.

**Branch:** `closed-week-submissions`. **Prerequisite:** Task 2 committed.
**Scope guard:**
- Create: `client\src\app\features\publications\data\item-for-find-student-submissions.response.ts`, `client\src\app\features\publications\domain\closed-week-students.ts` + `.spec.ts`
- Modify: `client\src\app\features\publications\data\publications-api.service.ts`, `domain\whatsapp-reminder.ts` + `.spec.ts`, `state\publications.store.ts` + `.spec.ts`

**Interfaces:**
- Consumes: the two endpoints of Task 1.
- Produces:

```ts
export interface ItemForFindStudentSubmissionsResponse {
    studentId: string;
    studentName: string;
    teacherId: string;
    teacherName: string;
    phone: string;
    whatsAppNumber: string | null;
    isActive: boolean;
    slotRequestCount: number;
    targetCount: number | null;
}

export interface StudentSubmissionRow {
    studentId: string;
    studentName: string;
    phone: string;
    whatsAppUrl: string | null;
    isActive: boolean;
    slotRequestCount: number;
    targetCount: number | null;
    withoutFlexibility: boolean;
}

export interface TeacherStudentGroup {
    teacherId: string;
    teacherName: string;
    rows: StudentSubmissionRow[];
}

export interface ClosedWeekStudents {
    notSubmitted: TeacherStudentGroup[];
    submitted: TeacherStudentGroup[];
    notSubmittedCount: number;
    submittedCount: number;
    withoutFlexibilityCount: number;
}
```

- `isWithoutFlexibility(slotRequestCount: number, targetCount: number | null): boolean`
- `closedWeekStudentsOf(items: ItemForFindStudentSubmissionsResponse[]): ClosedWeekStudents`: splits by `targetCount === null`, keeps the API order, groups consecutive items by `teacherId` in order of first appearance.
- `whatsAppChatOnlyUrl(whatsAppNumber: string): string` returns `https://wa.me/{whatsAppNumber}`.
- `PublicationsApiService.findStudentSubmissions(id: string, teacherId: string): Observable<ItemForFindStudentSubmissionsResponse[]>` and `findSchoolStudentSubmissions(id: string)`.
- `PublicationsStore`:
  - `closedWeekStudents: Signal<ClosedWeekStudents | null>` (`null` until loaded);
  - `closedWeekTeacherId: Signal<string | null>` (`null` = all Teachers);
  - `closedWeekIsLoading: Signal<boolean>`;
  - `closedWeekError: Signal<string | null>` (`'publications.closedWeek.loadFailed'` on error);
  - `selectClosedWeekTeacher(teacherId: string | null): void` (ignored unless Administrator).

- [ ] **Step 3.1: Write the failing domain tests**

`closed-week-students.spec.ts`:

```ts
it.each([
    [1, 1, true],
    [2, 2, true],
    [3, 3, false],
    [3, 2, false],
    [8, 3, false],
    [0, null, false],
])('isWithoutFlexibility(%i, %s) is %s', (slotRequests, target, expected) =>
    expect(isWithoutFlexibility(slotRequests, target)).toBe(expected));

it('puts not-submitted students in their own group, in API order')
// items: Noa (t1, null), Omer (t1, 2/2), Dana (t2, null) → notSubmitted = [t1: [Noa], t2: [Dana]], submitted = [t1: [Omer]]

it('counts each group and the students without flexibility')
// notSubmittedCount 2, submittedCount 1, withoutFlexibilityCount 1

it('builds a WhatsApp chat link only when there is a number')
// whatsAppNumber "972501234567" → "https://wa.me/972501234567"; null → whatsAppUrl null
```

`whatsapp-reminder.spec.ts`: `whatsAppChatOnlyUrl('972501234567')` is `'https://wa.me/972501234567'`.

- [ ] **Step 3.2: Run them to verify they fail**

Run: `... ng.js test --watch=false --include src/app/features/publications/domain/closed-week-students.spec.ts --include src/app/features/publications/domain/whatsapp-reminder.spec.ts`
Expected: FAIL, the module and function don't exist.

- [ ] **Step 3.3: Implement the domain file, the response type, the two API calls and `whatsAppChatOnlyUrl`**

The API calls mirror `findStudentsWithoutSubmission` / `findSchoolStudentsWithoutSubmission` with the paths `student-submissions` and `school-student-submissions`.

- [ ] **Step 3.4: Write the failing store tests**

In `publications.store.spec.ts`, next to the reminder tests, with the same fakes:

```ts
it('loads the school list while the publication is closed, for an administrator')
// closed Publication → findSchoolStudentSubmissions(id) called once; closedWeekStudents().submittedCount matches

it('loads the own list while closed, for a teacher-role user')
// findStudentSubmissions(id, auth.teacherId()) called

it('does not load the list while the publication is open')
// open Publication → neither call; closedWeekStudents() is null

it('filters to one teacher and back')
// selectClosedWeekTeacher('t2') → only t2 groups; selectClosedWeekTeacher(null) → all; no new API call

it('resets the filter when the publication changes')

it('reports a load failure')
// API error → closedWeekError() === 'publications.closedWeek.loadFailed'
```

- [ ] **Step 3.5: Implement the store state**

- `closedWeekResource`: like `remindersResource`, but `params` returns `undefined` unless `publication?.state === PublicationState.closed`, and the loader calls the two new API methods.
- `closedWeekTeacherIdState`: a `linkedSignal` reset to `null` on `publication()?.id`, like `reminderTeacherIdState`.
- `closedWeekStudents`: `computed` from the resource value filtered by `closedWeekTeacherIdState` (by `teacherId`), then `closedWeekStudentsOf`.

- [ ] **Step 3.6: Run the client suite**

Run: `... ng.js test --watch=false`
Expected: all pass; the counts grow by the new tests only.

- [ ] **Step 3.7: Commit**

```bash
git add client/src/app/features/publications/data client/src/app/features/publications/domain client/src/app/features/publications/state
git commit -m "feat(publications): load each student's slot requests on a closed week, grouped by teacher"
```
