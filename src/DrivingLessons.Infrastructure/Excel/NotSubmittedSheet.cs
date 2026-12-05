using ClosedXML.Excel;
using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;

namespace DrivingLessons.Infrastructure.Excel;

public static class NotSubmittedSheet
{
    private sealed record Column(
        string Header,
        double Width,
        Func<ItemForFindStudentsWithoutSubmissionResponse, XLCellValue> Value);

    public const string Name = "לא הגישו";

    private const string EveryoneSubmitted = "כל התלמידים הגישו";
    private const int HeaderRow = 1;
    private const int FirstStudentRow = 2;
    private const int FirstColumn = 1;

    private static readonly Column StudentColumn = new(
        "שם התלמיד/ה",
        24,
        student => student.StudentName);

    private static readonly Column TeacherColumn = new(
        "מורה",
        16,
        student => student.TeacherName);

    private static readonly Column PhoneColumn = new(
        "טלפון",
        16,
        student => student.Phone);

    private static readonly Column CarColumn = new(
        "רכב",
        24,
        student => student.CarName);

    private static readonly Column[] PerTeacherColumns =
    [
        StudentColumn,
        PhoneColumn,
        CarColumn
    ];

    private static readonly Column[] AllTeachersColumns =
    [
        StudentColumn,
        TeacherColumn,
        PhoneColumn,
        CarColumn
    ];

    public static void AddTo(
        XLWorkbook workbook,
        IReadOnlyCollection<ItemForFindStudentsWithoutSubmissionResponse> students)
    {
        AddTo(workbook, students, PerTeacherColumns);
    }

    public static void AddWithTeacherTo(
        XLWorkbook workbook,
        IReadOnlyCollection<ItemForFindStudentsWithoutSubmissionResponse> students)
    {
        AddTo(workbook, students, AllTeachersColumns);
    }

    private static void AddTo(
        XLWorkbook workbook,
        IReadOnlyCollection<ItemForFindStudentsWithoutSubmissionResponse> students,
        IReadOnlyList<Column> columns)
    {
        var sheet = workbook.Worksheets.Add(Name);
        sheet.RightToLeft = true;

        FormatColumns(sheet, columns);
        WriteHeader(sheet, columns);
        sheet.SheetView.FreezeRows(HeaderRow);

        if (!students.Any())
        {
            sheet.Cell(FirstStudentRow, FirstColumn).Value = EveryoneSubmitted;

            return;
        }

        WriteStudents(sheet, students, columns);

        var lastRow = HeaderRow + students.Count;
        sheet.Range(HeaderRow, FirstColumn, lastRow, columns.Count).SetAutoFilter();
    }

    private static void FormatColumns(IXLWorksheet sheet, IReadOnlyList<Column> columns)
    {
        for (var index = 0; index < columns.Count; index++)
        {
            sheet.Column(index + FirstColumn).Width = columns[index].Width;
        }
    }

    private static void WriteHeader(IXLWorksheet sheet, IReadOnlyList<Column> columns)
    {
        for (var index = 0; index < columns.Count; index++)
        {
            sheet.Cell(HeaderRow, index + FirstColumn).Value = columns[index].Header;
        }

        sheet.Row(HeaderRow).Style.Font.Bold = true;
    }

    private static void WriteStudents(
        IXLWorksheet sheet,
        IReadOnlyCollection<ItemForFindStudentsWithoutSubmissionResponse> students,
        IReadOnlyList<Column> columns)
    {
        var ordered = students
                          .OrderBy(x => x.TeacherName, StringComparer.Ordinal)
                          .ThenBy(x => x.StudentName, StringComparer.Ordinal)
                          .ThenBy(x => x.StudentId);

        var row = FirstStudentRow;

        foreach (var student in ordered)
        {
            WriteStudent(sheet.Row(row), student, columns);
            row++;
        }
    }

    private static void WriteStudent(
        IXLRow row,
        ItemForFindStudentsWithoutSubmissionResponse student,
        IReadOnlyList<Column> columns)
    {
        for (var index = 0; index < columns.Count; index++)
        {
            row.Cell(index + FirstColumn).Value = columns[index].Value(student);
        }
    }
}
