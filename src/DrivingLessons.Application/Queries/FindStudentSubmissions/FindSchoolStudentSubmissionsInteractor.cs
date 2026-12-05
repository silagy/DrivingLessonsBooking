using DrivingLessons.Application.Common.Exceptions;
using DrivingLessons.Domain.Values;

namespace DrivingLessons.Application.Queries.FindStudentSubmissions;

public class FindSchoolStudentSubmissionsInteractor
{
    private readonly IStudentQueries studentQueries;
    private readonly ISubmissionQueries submissionQueries;

    public FindSchoolStudentSubmissionsInteractor(IStudentQueries studentQueries, ISubmissionQueries submissionQueries)
    {
        this.studentQueries = studentQueries;
        this.submissionQueries = submissionQueries;
    }

    public async Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>> ExecuteAsync(Guid publicationId)
    {
        var resolvedPublicationId = PublicationId.Of(publicationId);

        var notSubmitted = await studentQueries.FindWithoutSubmissionAsync(publicationId, null)
                           ?? throw new PublicationNotFoundException(resolvedPublicationId);

        var submitted = await submissionQueries.FindSubmittedStudentsAsync(publicationId, null);

        return notSubmitted
                   .Select(ItemForFindStudentSubmissionsResponse.NotSubmitted)
                   .Concat(submitted)
                   .ToList();
    }
}
