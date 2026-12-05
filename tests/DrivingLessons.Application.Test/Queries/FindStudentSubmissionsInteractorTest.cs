using DrivingLessons.Application.Auth;
using DrivingLessons.Application.Common.Exceptions;
using DrivingLessons.Application.Queries;
using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;
using DrivingLessons.Application.Queries.FindStudentSubmissions;
using DrivingLessons.Domain.Values;
using FakeItEasy;
using Shouldly;

namespace DrivingLessons.Application.Test.Queries;

[TestClass]
public class FindStudentSubmissionsInteractorTest
{
    private const string NotSubmittedStudentName = "Noa";
    private const string SubmittedStudentName = "Omer";
    private const string WhatsAppNumber = "972501234567";

    private IStudentQueries studentQueries = null!;
    private ISubmissionQueries submissionQueries = null!;
    private ICurrentUser currentUser = null!;
    private FindStudentSubmissionsInteractor interactor = null!;
    private Guid publicationId;
    private TeacherId ownTeacherId = null!;
    private TeacherId otherTeacherId = null!;

    [TestInitialize]
    public void Init()
    {
        studentQueries = A.Fake<IStudentQueries>();
        submissionQueries = A.Fake<ISubmissionQueries>();
        currentUser = A.Fake<ICurrentUser>();
        interactor = new FindStudentSubmissionsInteractor(studentQueries, submissionQueries, currentUser);

        publicationId = Guid.NewGuid();
        ownTeacherId = TeacherId.New();
        otherTeacherId = TeacherId.New();
        IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse> notSubmitted =
        [
            new ItemForFindStudentsWithoutSubmissionResponse
            {
                StudentId = Guid.NewGuid(),
                StudentName = NotSubmittedStudentName,
                Phone = WhatsAppNumber,
                WhatsAppNumber = WhatsAppNumber
            }
        ];
        IReadOnlyList<ItemForFindStudentSubmissionsResponse> submitted =
        [
            new ItemForFindStudentSubmissionsResponse
            {
                StudentId = Guid.NewGuid(),
                StudentName = SubmittedStudentName,
                IsActive = false,
                SlotRequestCount = 2,
                TargetCount = 2
            }
        ];

        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, A<Guid?>._)).Returns(notSubmitted);
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, A<Guid?>._)).Returns(submitted);
    }

    [TestMethod]
    public async Task Lists_Not_Submitted_Students_First_Then_Submitted()
    {
        //given
        SignedInAs(Role.Teacher, ownTeacherId);

        //when
        var result = await interactor.ExecuteAsync(publicationId, ownTeacherId.Value);

        //then
        result.Select(x => x.StudentName).ShouldBe([NotSubmittedStudentName, SubmittedStudentName]);
        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, ownTeacherId.Value))
         .MustHaveHappenedOnceExactly();
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, ownTeacherId.Value))
         .MustHaveHappenedOnceExactly();
    }

    [TestMethod]
    public async Task Not_Submitted_Student_Has_No_Target_And_No_Slot_Requests()
    {
        //given
        SignedInAs(Role.Teacher, ownTeacherId);

        //when
        var result = await interactor.ExecuteAsync(publicationId, ownTeacherId.Value);

        //then
        result[0].IsActive.ShouldBeTrue();
        result[0].SlotRequestCount.ShouldBe(0);
        result[0].TargetCount.ShouldBeNull();
        result[0].Phone.ShouldBe(WhatsAppNumber);
        result[0].WhatsAppNumber.ShouldBe(WhatsAppNumber);
    }

    [TestMethod]
    public async Task Submitted_Student_Keeps_Counts_And_Activity()
    {
        //given
        SignedInAs(Role.Teacher, ownTeacherId);

        //when
        var result = await interactor.ExecuteAsync(publicationId, ownTeacherId.Value);

        //then
        result[1].SlotRequestCount.ShouldBe(2);
        result[1].TargetCount.ShouldBe(2);
        result[1].IsActive.ShouldBeFalse();
    }

    [TestMethod]
    public async Task Other_Teachers_List_Is_Not_Found()
    {
        //given
        SignedInAs(Role.Teacher, ownTeacherId);

        //when
        var act = () => interactor.ExecuteAsync(publicationId, otherTeacherId.Value);

        //then
        await Should.ThrowAsync<PublicationNotFoundException>(act);
        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(A<Guid>._, A<Guid?>._))
         .MustNotHaveHappened();
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(A<Guid>._, A<Guid?>._))
         .MustNotHaveHappened();
    }

    [TestMethod]
    public async Task Teacher_Without_A_Linked_Teacher_Reaches_No_List()
    {
        //given
        SignedInAs(Role.Teacher, null);

        //when
        var act = () => interactor.ExecuteAsync(publicationId, ownTeacherId.Value);

        //then
        await Should.ThrowAsync<PublicationNotFoundException>(act);
        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(A<Guid>._, A<Guid?>._))
         .MustNotHaveHappened();
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(A<Guid>._, A<Guid?>._))
         .MustNotHaveHappened();
    }

    [TestMethod]
    public async Task Administrator_Sees_Any_Teachers_List()
    {
        //given
        SignedInAs(Role.Administrator, null);

        //when
        var result = await interactor.ExecuteAsync(publicationId, otherTeacherId.Value);

        //then
        result.Count.ShouldBe(2);
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(publicationId, otherTeacherId.Value))
         .MustHaveHappenedOnceExactly();
    }

    [TestMethod]
    public async Task Publication_Must_Exist()
    {
        //given
        SignedInAs(Role.Administrator, null);

        A.CallTo(() => studentQueries.FindWithoutSubmissionAsync(publicationId, A<Guid?>._))
         .Returns((IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse>?)null);

        //when
        var act = () => interactor.ExecuteAsync(publicationId, ownTeacherId.Value);

        //then
        await Should.ThrowAsync<PublicationNotFoundException>(act);
        A.CallTo(() => submissionQueries.FindSubmittedStudentsAsync(A<Guid>._, A<Guid?>._))
         .MustNotHaveHappened();
    }

    private void SignedInAs(Role role, TeacherId? linkedTeacherId)
    {
        A.CallTo(() => currentUser.Role).Returns(role);
        A.CallTo(() => currentUser.TeacherId).Returns(linkedTeacherId);
    }
}
