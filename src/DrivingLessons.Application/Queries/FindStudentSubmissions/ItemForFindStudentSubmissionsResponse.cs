using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;

namespace DrivingLessons.Application.Queries.FindStudentSubmissions;

public class ItemForFindStudentSubmissionsResponse
{
    public Guid StudentId { get; init; }
    public string StudentName { get; init; } = string.Empty;
    public Guid TeacherId { get; init; }
    public string TeacherName { get; init; } = string.Empty;
    public string Phone { get; init; } = string.Empty;
    public string? WhatsAppNumber { get; init; }
    public bool IsActive { get; init; }
    public int SlotRequestCount { get; init; }
    public int? TargetCount { get; init; }
    public bool IsWithoutFlexibility { get; init; }

    public static ItemForFindStudentSubmissionsResponse NotSubmitted(
        ItemForFindStudentsWithoutSubmissionResponse student)
    {
        return new ItemForFindStudentSubmissionsResponse
        {
            StudentId = student.StudentId,
            StudentName = student.StudentName,
            TeacherId = student.TeacherId,
            TeacherName = student.TeacherName,
            Phone = student.Phone,
            WhatsAppNumber = student.WhatsAppNumber,
            IsActive = true,
            SlotRequestCount = 0,
            TargetCount = null,
            IsWithoutFlexibility = false
        };
    }
}
