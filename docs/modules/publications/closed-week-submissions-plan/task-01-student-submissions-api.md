# Task 1: Submissions per Student - the API

Part of [Who Submitted and How Much, After Close](README.md). Read the README's Current State and Decisions 1 to 3 first.

**Branch:** `closed-week-submissions`. **Prerequisite:** Task 0 reported.
**Scope guard:**
- Create: `src\DrivingLessons.Application\Queries\FindStudentSubmissions\ItemForFindStudentSubmissionsResponse.cs`, `FindStudentSubmissionsInteractor.cs`, `FindSchoolStudentSubmissionsInteractor.cs`
- Modify: `src\DrivingLessons.Application\Queries\ISubmissionQueries.cs`, `src\DrivingLessons.Infrastructure\EntityFramework\Queries\SubmissionQueries.cs`, `src\DrivingLessons.Application\DependencyInjection.cs` (next to the `FindStudentsWithoutSubmission` registrations)
- Modify: `src\DrivingLessons.Presentation.Web\Controllers\Publication\PublicationQueryController.cs`, `PublicationSchoolQueryController.cs`
- Test: `tests\DrivingLessons.Application.Test\Queries\FindStudentSubmissionsInteractorTest.cs`, `FindSchoolStudentSubmissionsInteractorTest.cs` (new), `tests\DrivingLessons.Application.Test\Auth\ControllerAuthorizationTest.cs`

**Interfaces:**
- Consumes: `IStudentQueries.FindWithoutSubmissionAsync(Guid, Guid?)` (unchanged), `ICurrentUser`, `CurrentUserExtension.MayReach(TeacherId)`, `PublicationNotFoundException(PublicationId)`, `PhoneNumber.ToWhatsAppNumber()`.
- Produces:
  - `ItemForFindStudentSubmissionsResponse` with `{ get; init; }` properties: `Guid StudentId`, `string StudentName = string.Empty`, `Guid TeacherId`, `string TeacherName = string.Empty`, `string Phone = string.Empty`, `string? WhatsAppNumber`, `bool IsActive`, `int SlotRequestCount`, `int? TargetCount`.
  - `ISubmissionQueries.FindSubmittedStudentsAsync(Guid publicationId, Guid? teacherId): Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>>`.
  - `GET api/publications/{id:guid}/student-submissions?teacherId={guid}`: 200, 401, or 404.
  - `GET api/publications/{id:guid}/school-student-submissions`: 200, 401, 403 for a Teacher-role User, or 404.
  - Both answer a JSON array of `{ studentId, studentName, teacherId, teacherName, phone, whatsAppNumber, isActive, slotRequestCount, targetCount }`, not-submitted items first.

- [ ] **Step 1.1: Write the failing interactor tests**

Set them up like `FindStudentsWithoutSubmissionInteractorTest`: fakes for `IStudentQueries`, `ISubmissionQueries` and `ICurrentUser`, the same `SignedInAs(Role role, TeacherId? linkedTeacherId)` helper, `publicationId = Guid.NewGuid()`, `ownTeacherId` / `otherTeacherId = TeacherId.New()`. The student fake returns one not-submitted item, Noa (`WhatsAppNumber = "972501234567"`); the submission fake returns one submitted item, Omer (`SlotRequestCount = 2`, `TargetCount = 2`, `IsActive = false`).

`FindStudentSubmissionsInteractorTest`:

```csharp
[TestMethod]
public async Task Lists_Not_Submitted_Students_First_Then_Submitted()
// SignedInAs(Role.Teacher, ownTeacherId); result = ExecuteAsync(publicationId, ownTeacherId.Value)
// result.Select(x => x.StudentName).ShouldBe(["Noa", "Omer"]);
// A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, ownTeacherId.Value)).MustHaveHappenedOnceExactly();
// A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, ownTeacherId.Value)).MustHaveHappenedOnceExactly();

[TestMethod]
public async Task Not_Submitted_Student_Has_No_Target_And_No_Slot_Requests()
// result[0]: IsActive true, SlotRequestCount 0, TargetCount null, Phone and WhatsAppNumber "972501234567" carried over

[TestMethod]
public async Task Submitted_Student_Keeps_Counts_And_Activity()
// result[1]: SlotRequestCount 2, TargetCount 2, IsActive false

[TestMethod]
public async Task Other_Teachers_List_Is_Not_Found()
// SignedInAs(Role.Teacher, ownTeacherId); ExecuteAsync(publicationId, otherTeacherId.Value) → PublicationNotFoundException;
// neither query called

[TestMethod]
public async Task Teacher_Without_A_Linked_Teacher_Reaches_No_List()
// SignedInAs(Role.Teacher, null) → PublicationNotFoundException, neither query called

[TestMethod]
public async Task Administrator_Sees_Any_Teachers_List()
// SignedInAs(Role.Administrator, null); ExecuteAsync(publicationId, otherTeacherId.Value) returns 2 items

[TestMethod]
public async Task Publication_Must_Exist()
// student query returns null → PublicationNotFoundException; submission query not called
```

`FindSchoolStudentSubmissionsInteractorTest`:

```csharp
[TestMethod]
public async Task Lists_Every_Teachers_Students_Not_Submitted_First()
// ExecuteAsync(publicationId) → ["Noa", "Omer"]; both queries called with (publicationId, null)

[TestMethod]
public async Task Publication_Must_Exist()
// student query returns null → PublicationNotFoundException
```

- [ ] **Step 1.2: Run them to verify they fail**

Run: `dotnet test tests\DrivingLessons.Application.Test --filter "FullyQualifiedName~StudentSubmissions"`
Expected: the build fails, because the interactors and `FindSubmittedStudentsAsync` don't exist.

- [ ] **Step 1.3: Implement `SubmissionQueries.FindSubmittedStudentsAsync`**

- Source: `teacherId is null ? PublicationSubmissions(publicationId) : TeacherSubmissions(publicationId, teacherId.Value)`.
- Join `dbContext.WeekSchedules` on `submission.WeekScheduleId`, then `dbContext.Teachers.IgnoreQueryFilters([QueryFilters.TeacherNotDeleted])` on the Week Schedule's `TeacherId`, then `dbContext.Students` on `submission.StudentId` (no `IsActive` filter: Inactive Students stay listed).
- Order by Teacher name, Student name, Student id. Select Student id, name, `Phone`, `IsActive`, Teacher id and name, `SlotRequestCount = submission.SlotRequests.Count()`, `submission.TargetCount`.
- After `ToListAsync()`, map in memory, unwrapping value objects; `WhatsAppNumber = x.Phone.ToWhatsAppNumber()?.Value`, `TargetCount = x.TargetCount.Value`.

- [ ] **Step 1.4: Implement the interactors, DI and endpoints**

- **`FindStudentSubmissionsInteractor(IStudentQueries, ISubmissionQueries, ICurrentUser)`:**
  - If `!currentUser.MayReach(TeacherId.Of(teacherId))`, throw `PublicationNotFoundException(PublicationId.Of(publicationId))`.
  - `notSubmitted = await studentQueries.FindWithoutSubmissionAsync(publicationId, teacherId) ?? throw` the same exception.
  - `submitted = await submissionQueries.FindSubmittedStudentsAsync(publicationId, teacherId)`.
  - Return `notSubmitted.Select(NotSubmittedItemOf).Concat(submitted).ToList()`, where `NotSubmittedItemOf` copies the six shared fields with `IsActive = true`, `SlotRequestCount = 0`, `TargetCount = null`.
- **`FindSchoolStudentSubmissionsInteractor(IStudentQueries, ISubmissionQueries)`:** the same with `teacherId: null` and no `MayReach`. Put the shared mapping in one place both use: a `public static` method on `ItemForFindStudentSubmissionsResponse`, `NotSubmitted(ItemForFindStudentsWithoutSubmissionResponse student)`.
- **DI:** `services.AddScoped<...>()` for both.
- **`PublicationQueryController.FindStudentSubmissions`:** `[HttpGet("{id:guid}/student-submissions")]`, `[EndpointSummary("Lists the teacher's students for a publication with their slot request and target counts")]`, `ProducesResponseType` 200 (`IReadOnlyList<ItemForFindStudentSubmissionsResponse>`), 401, 404; `[FromRoute] Guid id, [FromQuery] Guid teacherId`.
- **`PublicationSchoolQueryController.FindSchoolStudentSubmissions`:** `[HttpGet("{id:guid}/school-student-submissions")]`, `[EndpointSummary("Lists every teacher's students for a publication with their slot request and target counts")]`, 200, 401, 403, 404.
- **`ControllerAuthorizationTest`:** add `"PublicationQueryController.FindStudentSubmissions"` to `TeacherOrAdministratorEndpoints`, and `[DataRow("PublicationSchoolQueryController.FindSchoolStudentSubmissions")]` to the Administrator-only test that already lists `FindSchoolStudentsWithoutSubmission`.

- [ ] **Step 1.5: Run the tests**

Run: `dotnet test`
Expected: all pass. Application gains 9 interactor tests, 1 Administrator-only data row and 1 `TeacherOrAdministratorEndpoints` entry; nothing else changes compared with Task 0.

- [ ] **Step 1.6: Smoke both endpoints against the dev database**

1. Start the API on port 5480 against the compose Postgres. Sign in as the dev Administrator with `POST api/auth/login`, its body in a file.
2. Pick a `Closed` Publication with Submissions (the dashboard's week picker shows its state).
3. `GET api/publications/{id}/school-student-submissions`. Compare with `psql` on `drivinglessonsbooking-postgres-1`:
   - items with `targetCount: null` = `GET .../school-students-without-submission` (same Students, same order);
   - items with a target = the `submissions` rows of this Publication, each `slotRequestCount` = its `slot_requests` row count, `teacherName` = the Week Schedule's Teacher.
   No Student appears twice.
4. `GET api/publications/{id}/student-submissions?teacherId=<one teacher>`: exactly that Teacher's items from step 3.
5. Change Teacher for a Student who has a Submission in this Publication (body in a file). Expected: still once, under the old Teacher, with a target.
6. A random Publication id gives 404 on both endpoints.

Record counts only, never names or phones. Undo dev data changes only if they get in the way of later tasks.

- [ ] **Step 1.7: Commit**

```bash
git add src/DrivingLessons.Application src/DrivingLessons.Infrastructure/EntityFramework/Queries/SubmissionQueries.cs src/DrivingLessons.Presentation.Web/Controllers/Publication tests/DrivingLessons.Application.Test
git commit -m "feat(publications): list each student's slot requests and target for a publication, per teacher and school-wide"
```
