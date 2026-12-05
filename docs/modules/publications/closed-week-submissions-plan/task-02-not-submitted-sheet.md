# Task 2: The `לא הגישו` Excel sheet

Part of [Who Submitted and How Much, After Close](README.md). Read the README's Current State and Decisions 8 and 9, and intent §4.5, first.

**Branch:** `closed-week-submissions`. **Prerequisite:** Task 1 committed.
**Scope guard:**
- Create: `src\DrivingLessons.Infrastructure\Excel\NotSubmittedSheet.cs`
- Modify: `src\DrivingLessons.Application\Queries\FindStudentsWithoutSubmission\ItemForFindStudentsWithoutSubmissionResponse.cs`, `src\DrivingLessons.Infrastructure\EntityFramework\Queries\StudentQueries.cs` (`FindWithoutSubmissionAsync` only)
- Modify: `src\DrivingLessons.Infrastructure\Excel\ExcelGenerator.cs`, `CarSheetNames.cs`
- Test: `tests\DrivingLessons.Application.Test\Excel\ExcelGeneratorTest.cs`, `ExcelTypographyTest.cs` (constructor only), `CarSheetNamesTest.cs`

**Interfaces:**
- Consumes: `IStudentQueries.FindWithoutSubmissionAsync(Guid publicationId, Guid? teacherId)`.
- Produces:
  - `ItemForFindStudentsWithoutSubmissionResponse.CarName`: `string`, default `string.Empty`. The reminders JSON gains a `carName` field the client ignores.
  - `NotSubmittedSheet` (public static): `const string Name = "לא הגישו"`, `AddTo(XLWorkbook workbook, IReadOnlyCollection<ItemForFindStudentsWithoutSubmissionResponse> students)`, `AddWithTeacherTo(...)` with the same parameters.
  - `ExcelGenerator(IPublicationRepository, IWeekScheduleQueries, ISubmissionQueries, IStudentQueries)`.

Sheet layout (intent §4.5), right-to-left, header row 1 in bold and frozen, auto-filter over the header and rows, rows from row 2:

| File | Columns (header, width) |
|------|-------------------------|
| Teacher's | `שם התלמיד/ה` 24, `טלפון` 16, `רכב` 24 |
| All-teachers | `שם התלמיד/ה` 24, `מורה` 16, `טלפון` 16, `רכב` 24 |

- Rows ordered by `TeacherName`, then `StudentName` (both `StringComparer.Ordinal`), then `StudentId`.
- When there are no students, cell A2 holds `כל התלמידים הגישו` and there is no auto-filter.

- [ ] **Step 2.1: Write the failing tests**

In `ExcelGeneratorTest`:
- add `private IStudentQueries studentQueries` (fake), pass it to the constructor, and in `Init` make `FindWithoutSubmissionAsync(A<Guid>._, A<Guid?>._)` return an empty list;
- update the two tests that assert the sheet list, so the expected names end with `"לא הגישו"`: `Workbook_Is_The_Summary_Only_When_There_Are_No_Requests` becomes `Workbook_Is_The_Summary_And_Not_Submitted_When_There_Are_No_Requests` (`["סיכום", "לא הגישו"]`), and `Workbook_Has_The_Summary_Then_A_Sheet_Per_Car_By_Name` gains the last name; the same for `School__Workbook_Is_The_Summary_Only_When_There_Are_No_Requests`.

New tests (a helper `Missing(string studentName, string teacherName, string phone, string carName)` builds an item):

```csharp
[TestMethod]
public async Task Not_Submitted_Sheet_Lists_Name_Phone_And_Car_Ordered_By_Name()
// fake returns Yael (03-6123456, "ג'ילי - 25443704") then Avi (050-1234567, "קיה - 11122233")
// sheet "לא הגישו": row 1 = ["שם התלמיד/ה", "טלפון", "רכב"]; row 2 = Avi's three values; row 3 = Yael's;
// sheet.RightToLeft.ShouldBeTrue();

[TestMethod]
public async Task Not_Submitted_Sheet_Asks_For_The_Teachers_Students()
// A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publication.Id.Value, teacherId.Value)).MustHaveHappenedOnceExactly();

[TestMethod]
public async Task Not_Submitted_Sheet_Says_Everyone_Submitted_When_No_One_Is_Missing()
// sheet "לא הגישו": A2 = "כל התלמידים הגישו", A3 empty

[TestMethod]
public async Task Not_Submitted_Sheet_Comes_After_The_Car_Sheets()
// one request on car "מאזדה" and one missing Student: sheet names = ["סיכום", "מאזדה", "לא הגישו"]

[TestMethod]
public async Task A_Car_Named_Like_The_Not_Submitted_Sheet_Gets_A_Number()
// a request on car "לא הגישו": sheet names = ["סיכום", "לא הגישו (2)", "לא הגישו"]

[TestMethod]
public async Task School__Not_Submitted_Sheet_Has_A_Teacher_Column_Ordered_By_Teacher_Then_Name()
// fake (publication.Id.Value, null) returns Yael/משה כהן, Avi/משה כהן, Noa/דנה לוי
// row 1 = ["שם התלמיד/ה", "מורה", "טלפון", "רכב"]; names in rows 2-4 = Noa, Avi, Yael
```

In `CarSheetNamesTest`, add a data row: a car named `לא הגישו` gets `לא הגישו (2)`, as the existing reserved-name rows do for `סיכום`.

In `ExcelTypographyTest`, pass a fake `IStudentQueries` that returns an empty list.

- [ ] **Step 2.2: Run them to verify they fail**

Run: `dotnet test tests\DrivingLessons.Application.Test --filter "FullyQualifiedName~Excel"`
Expected: the build fails (constructor, `CarName`).

- [ ] **Step 2.3: Add `CarName` to the not-submitted query**

In `FindWithoutSubmissionAsync`, join `dbContext.Cars.IgnoreQueryFilters([QueryFilters.CarNotDeleted])` on `student.CarId`, select `CarName = car.Name`, and map `CarName = x.CarName.Value`. Order and filters stay as they are.

- [ ] **Step 2.4: Implement `NotSubmittedSheet` and wire it**

- `NotSubmittedSheet` follows `RequestDetailSheet`'s shape: a private `Column(string Header, double Width, Func<ItemForFindStudentsWithoutSubmissionResponse, XLCellValue> Value)` record and two column arrays.
- `ExcelGenerator.GenerateAsync`: after the car sheets, `NotSubmittedSheet.AddTo(workbook, await studentQueries.FindWithoutSubmissionAsync(publicationId.Value, teacherGuid) ?? [])`.
- `GenerateForSchoolAsync`: `NotSubmittedSheet.AddWithTeacherTo(workbook, await studentQueries.FindWithoutSubmissionAsync(publicationGuid, null) ?? [])`.
- `CarSheetNames.ReservedNames`: add `NotSubmittedSheet.Name`.

- [ ] **Step 2.5: Run the tests**

Run: `dotnet test`
Expected: all pass. Application gains 6 Excel tests and 1 data row, compared with Task 1.

- [ ] **Step 2.6: Smoke the files**

With the API from Task 1 on 5480, download `GET api/publications/{id}/excel?teacherId=<teacher>` and `GET api/publications/{id}/school-excel` for the Closed Publication into the scratchpad. Open each with ClosedXML in a throwaway `dotnet script`, or read them with the `xlsx` skill. Expected:
- the last sheet is `לא הגישו`;
- its row count matches the `targetCount: null` items of Task 1 step 3 (for that Teacher, and for the school);
- the car column is filled.

Record counts only. Delete the downloaded files after.

- [ ] **Step 2.7: Commit**

```bash
git add src/DrivingLessons.Application/Queries/FindStudentsWithoutSubmission/ItemForFindStudentsWithoutSubmissionResponse.cs src/DrivingLessons.Infrastructure/EntityFramework/Queries/StudentQueries.cs src/DrivingLessons.Infrastructure/Excel tests/DrivingLessons.Application.Test/Excel
git commit -m "feat(excel): a לא הגישו sheet of the students who didn't submit, in the teacher's and the all-teachers file"
```
