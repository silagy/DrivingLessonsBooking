using DrivingLessons.Application.Auth;
using DrivingLessons.Application.Common.Exceptions;
using DrivingLessons.Domain.Values;

namespace DrivingLessons.Application.Queries.FindStudentSubmissions;

public class FindStudentSubmissionsInteractor
{
    private readonly IStudentQueries studentQueries;
    private readonly ISubmissionQueries submissionQueries;
    private readonly ICurrentUser currentUser;

    public FindStudentSubmissionsInteractor(
        IStudentQueries studentQueries,
        ISubmissionQueries submissionQueries,
        ICurrentUser currentUser)
    {
        this.studentQueries = studentQueries;
        this.submissionQueries = submissionQueries;
        this.currentUser = currentUser;
    }

    public async Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>> ExecuteAsync(
        Guid publicationId,
        Guid teacherId)
    {
        var resolvedPublicationId = PublicationId.Of(publicationId);
        var resolvedTeacherId = TeacherId.Of(teacherId);

        if (!currentUser.MayReach(resolvedTeacherId))
        {
            throw new PublicationNotFoundException(resolvedPublicationId);
        }

        var notSubmitted = await studentQueries.FindWithoutSubmissionAsync(publicationId, teacherId)
                           ?? throw new PublicationNotFoundException(resolvedPublicationId);

        var submitted = await submissionQueries.FindSubmittedStudentsAsync(publicationId, teacherId);

        return notSubmitted
                   .Select(ItemForFindStudentSubmissionsResponse.NotSubmitted)
                   .Concat(submitted)
                   .ToList();
    }
}
