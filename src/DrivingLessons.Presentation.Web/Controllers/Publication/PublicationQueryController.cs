using DrivingLessons.Application.Queries.DownloadPublicationExcel;
using DrivingLessons.Application.Queries.FindPublicationHistory;
using DrivingLessons.Application.Queries.FindSlotRequests;
using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;
using DrivingLessons.Application.Queries.FindStudentSubmissions;
using DrivingLessons.Application.Queries.GetPublication;
using DrivingLessons.Application.Queries.GetPublicationDashboard;
using DrivingLessons.Presentation.Web.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace DrivingLessons.Presentation.Web.Controllers.Publication;

[ApiController]
[Route("api/publications")]
[Tags("Publications")]
[Authorize(Policy = AuthorizationPolicies.TeacherOrAdministrator)]
public class PublicationQueryController : ControllerBase
{
    [HttpGet("by-week")]
    [EndpointSummary("Gets the publication for a calendar week")]
    [ProducesResponseType(typeof(GetPublicationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<GetPublicationResponse> GetByWeek(
        [FromServices] GetPublicationInteractor interactor,
        [FromQuery] DateOnly week)
    {
        return await interactor.ExecuteAsync(week);
    }

    [HttpGet("{id:guid}/dashboard")]
    [EndpointSummary("Gets the per-teacher dashboard of slot request counts for a publication")]
    [ProducesResponseType(typeof(GetPublicationDashboardResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<GetPublicationDashboardResponse> GetDashboard(
        [FromServices] GetPublicationDashboardInteractor interactor,
        [FromRoute] Guid id,
        [FromQuery] Guid teacherId)
    {
        return await interactor.ExecuteAsync(id, teacherId);
    }

    [HttpGet("{id:guid}/slots/{slotId:guid}/requests")]
    [EndpointSummary("Lists the students who requested a slot of the teacher's week, in submission order")]
    [ProducesResponseType(typeof(IReadOnlyList<ItemForFindSlotRequestsResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IReadOnlyList<ItemForFindSlotRequestsResponse>> FindSlotRequests(
        [FromServices] FindSlotRequestsInteractor interactor,
        [FromRoute] Guid id,
        [FromRoute] Guid slotId,
        [FromQuery] Guid teacherId)
    {
        return await interactor.ExecuteAsync(id, teacherId, slotId);
    }

    [HttpGet("{id:guid}/students-without-submission")]
    [EndpointSummary("Lists the teacher's active students who have not submitted for a publication")]
    [ProducesResponseType(typeof(IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse>> FindStudentsWithoutSubmission(
        [FromServices] FindStudentsWithoutSubmissionInteractor interactor,
        [FromRoute] Guid id,
        [FromQuery] Guid teacherId)
    {
        return await interactor.ExecuteAsync(id, teacherId);
    }

    [HttpGet("{id:guid}/student-submissions")]
    [EndpointSummary("Lists the teacher's students for a publication with their slot request and target counts")]
    [ProducesResponseType(typeof(IReadOnlyList<ItemForFindStudentSubmissionsResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IReadOnlyList<ItemForFindStudentSubmissionsResponse>> FindStudentSubmissions(
        [FromServices] FindStudentSubmissionsInteractor interactor,
        [FromRoute] Guid id,
        [FromQuery] Guid teacherId)
    {
        return await interactor.ExecuteAsync(id, teacherId);
    }

    [HttpGet("history")]
    [EndpointSummary("Gets the history of past publications per teacher with state and latest Excel version")]
    [ProducesResponseType(typeof(IReadOnlyList<ItemForFindPublicationHistoryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IReadOnlyList<ItemForFindPublicationHistoryResponse>> FindHistory(
        [FromServices] FindPublicationHistoryInteractor interactor)
    {
        return await interactor.ExecuteAsync();
    }

    [HttpGet("{id:guid}/excel")]
    [EndpointSummary("Downloads the teacher's Excel workbook for a publication")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadExcel(
        [FromServices] DownloadPublicationExcelInteractor interactor,
        [FromRoute] Guid id,
        [FromQuery] Guid teacherId)
    {
        var excel = await interactor.ExecuteAsync(id, teacherId);

        return File(excel.Content, excel.ContentType, excel.FileName);
    }
}
