using DrivingLessons.Application.Queries.FindSlotRequests;
using DrivingLessons.Application.Queries.FindStudentSubmissions;
using DrivingLessons.Domain.Values;

namespace DrivingLessons.Application.Queries;

public interface ISubmissionQueries
{
    Task<IReadOnlyDictionary<Guid, int>> GetSlotRequestCountsAsync(Guid publicationId);

    Task<IReadOnlyDictionary<Guid, int>> GetSlotRequestCountsAsync(Guid publicationId, Guid teacherId);

    Task<SubmissionStats> GetStatsAsync(Guid publicationId, Guid teacherId);

    Task<IReadOnlyList<SlotRequestDetail>> GetSlotRequestDetailsAsync(Guid publicationId);

    Task<IReadOnlyList<SlotRequestDetail>> GetSlotRequestDetailsAsync(Guid publicationId, Guid teacherId);

    Task<IReadOnlyList<ItemForFindSlotRequestsResponse>> FindSlotRequestsAsync(
        Guid publicationId,
        Guid teacherId,
        Guid slotId);

    Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>> FindSubmittedStudentsAsync(
        Guid publicationId,
        Guid? teacherId);
}

public record SubmissionStats(int StudentsSubmitted, int TotalPicks, DateTimeOffset? LastSubmissionAtUtc);

public record SlotRequestDetail(
    Guid SubmissionId,
    DayOfWeek Day,
    SlotWindowType Window,
    string StudentName,
    string TeacherName,
    Guid CarId,
    string CarName,
    SessionType SessionType,
    int TargetCount,
    int PickCount,
    string? Constraint);
