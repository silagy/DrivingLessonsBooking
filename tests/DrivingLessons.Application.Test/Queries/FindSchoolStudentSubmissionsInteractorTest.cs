using DrivingLessons.Application.Common.Exceptions;
using DrivingLessons.Application.Queries;
using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;
using DrivingLessons.Application.Queries.FindStudentSubmissions;
using FakeItEasy;
using Shouldly;

namespace DrivingLessons.Application.Test.Queries;

[TestClass]
public class FindSchoolStudentSubmissionsInteractorTest
{
    private const string NotSubmittedStudentName = "Noa";
    private const string SubmittedStudentName = "Omer";

    private IStudentQueries studentQueries = null!;
    private ISubmissionQueries submissionQueries = null!;
    private FindSchoolStudentSubmissionsInteractor interactor = null!;
    private Guid publicationId;

    [TestInitialize]
    public void Init()
    {
        studentQueries = A.Fake<IStudentQueries>();
        submissionQueries = A.Fake<ISubmissionQueries>();
        interactor = new FindSchoolStudentSubmissionsInteractor(studentQueries, submissionQueries);

        publicationId = Guid.NewGuid();
        IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse> notSubmitted =
        [
            new ItemForFindStudentsWithoutSubmissionResponse
            {
                StudentId = Guid.NewGuid(),
                StudentName = NotSubmittedStudentName,
                TeacherId = Guid.NewGuid(),
                TeacherName = "Dana",
                WhatsAppNumber = "972501234567"
            }
        ];
        IReadOnlyList<ItemForFindStudentSubmissionsResponse> submitted =
        [
            new ItemForFindStudentSubmissionsResponse
            {
                StudentId = Guid.NewGuid(),
                StudentName = SubmittedStudentName,
                TeacherId = Guid.NewGuid(),
                TeacherName = "Yossi",
                IsActive = false,
                SlotRequestCount = 2,
                TargetCount = 2,
                IsWithoutFlexibility = true
            }
        ];

        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, null)).Returns(notSubmitted);
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, null)).Returns(submitted);
    }

    [TestMethod]
    public async Task Lists_Every_Teachers_Students_Not_Submitted_First()
    {
        //when
        var result = await interactor.ExecuteAsync(publicationId);

        //then
        result.Select(x => x.StudentName).ShouldBe([NotSubmittedStudentName, SubmittedStudentName]);
        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, null))
         .MustHaveHappenedOnceExactly();
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, null))
         .MustHaveHappenedOnceExactly();
    }

    [TestMethod]
    public async Task Only_A_Submitted_Student_Can_Be_Without_Flexibility()
    {
        //when
        var result = await interactor.ExecuteAsync(publicationId);

        //then
        result.Select(x => x.IsWithoutFlexibility).ShouldBe([false, true]);
    }

    [TestMethod]
    public async Task Publication_Must_Exist()
    {
        //given
        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, null))
         .Returns((IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse>?)null);

        //when
        var act = () => interactor.ExecuteAsync(publicationId);

        //then
        await Should.ThrowAsync<PublicationNotFoundException>(act);
    }
}
