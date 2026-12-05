using DrivingLessons.Application.Queries;
using DrivingLessons.Application.Queries.FindStudents;
using DrivingLessons.Application.Queries.FindStudentsWithoutSubmission;
using DrivingLessons.Application.Queries.GetStudent;
using DrivingLessons.Application.Queries.IdentifyStudent;
using DrivingLessons.Domain.Values;
using Microsoft.EntityFrameworkCore;

namespace DrivingLessons.Infrastructure.EntityFramework.Queries;

public class StudentQueries : IStudentQueries
{
    private readonly DrivingLessonsDbContext dbContext;

    public StudentQueries(DrivingLessonsDbContext dbContext)
    {
        this.dbContext = dbContext;
    }

    public async Task<IReadOnlyCollection<ItemForFindStudentsResponse>> FindAsync(Guid? teacherId)
    {
        var students = dbContext.Students.AsQueryable();

        if (teacherId is not null)
        {
            var resolvedTeacherId = TeacherId.Of(teacherId.Value);
            students = students.Where(x => x.TeacherId == resolvedTeacherId);
        }

        var query = from student in students
                    join teacher in dbContext.Teachers.IgnoreQueryFilters([QueryFilters.TeacherNotDeleted])
                        on student.TeacherId equals teacher.Id
                    join car in dbContext.Cars.IgnoreQueryFilters([QueryFilters.CarNotDeleted])
                        on student.CarId equals car.Id
                    orderby teacher.Name, student.Name
                    select new ItemForFindStudentsResponse
                    {
                        Id = student.Id.Value,
                        NationalId = student.NationalId.Value,
                        Name = student.Name.Value,
                        Phone = student.Phone.Value,
                        TeacherId = teacher.Id.Value,
                        TeacherName = teacher.Name.Value,
                        CarId = car.Id.Value,
                        CarName = car.Name.Value,
                        CarTransmission = car.Transmission,
                        IsCarOfTeacher = car.TeacherAssignments.Any(assignment => assignment.TeacherId == teacher.Id),
                        IsTeacherDeleted = teacher.IsDeleted,
                        IsCarDeleted = car.IsDeleted,
                        IsActive = student.IsActive
                    };

        return await query.ToListAsync();
    }

    public async Task<GetStudentResponse?> GetAsync(Guid id)
    {
        var studentId = StudentId.Of(id);

        var query = from student in dbContext.Students
                    join teacher in dbContext.Teachers.IgnoreQueryFilters([QueryFilters.TeacherNotDeleted])
                        on student.TeacherId equals teacher.Id
                    join car in dbContext.Cars.IgnoreQueryFilters([QueryFilters.CarNotDeleted])
                        on student.CarId equals car.Id
                    where student.Id == studentId
                    select new GetStudentResponse
                    {
                        Id = student.Id.Value,
                        NationalId = student.NationalId.Value,
                        Name = student.Name.Value,
                        Phone = student.Phone.Value,
                        TeacherId = teacher.Id.Value,
                        TeacherName = teacher.Name.Value,
                        CarId = car.Id.Value,
                        CarName = car.Name.Value,
                        CarTransmission = car.Transmission,
                        IsCarOfTeacher = car.TeacherAssignments.Any(assignment => assignment.TeacherId == teacher.Id),
                        IsTeacherDeleted = teacher.IsDeleted,
                        IsCarDeleted = car.IsDeleted,
                        Address = student.Address == null
                            ? null
                            : student.Address.Value,
                        StartDate = student.StartDate == null
                            ? null
                            : (DateOnly?)student.StartDate.Value,
                        LicenseType = student.LicenseType == null
                            ? null
                            : student.LicenseType.Value,
                        IsActive = student.IsActive
                    };

        return await query.FirstOrDefaultAsync();
    }

    public async Task<bool> IsInactiveAsync(NationalId nationalId)
    {
        return await dbContext
                         .Students
                         .AnyAsync(x => x.NationalId == nationalId && !x.IsActive);
    }

    public async Task<IReadOnlyList<ItemForFindStudentsWithoutSubmissionResponse>?> FindWithoutSubmissionAsync(
        Guid publicationId,
        Guid? teacherId)
    {
        var resolvedPublicationId = PublicationId.Of(publicationId);

        var weekStart = await dbContext
                                  .Publications
                                  .Where(x => x.Id == resolvedPublicationId)
                                  .Select(x => x.WeekStart)
                                  .FirstOrDefaultAsync();

        if (weekStart is null)
        {
            return null;
        }

        var students = dbContext.Students.Where(x => x.IsActive);

        if (teacherId is not null)
        {
            var resolvedTeacherId = TeacherId.Of(teacherId.Value);
            students = students.Where(x => x.TeacherId == resolvedTeacherId);
        }

        var query = from student in students
                    join weekSchedule in dbContext.WeekSchedules
                        on student.TeacherId equals weekSchedule.TeacherId
                    join teacher in dbContext.Teachers
                        on student.TeacherId equals teacher.Id
                    join car in dbContext.Cars.IgnoreQueryFilters([QueryFilters.CarNotDeleted])
                        on student.CarId equals car.Id
                    where weekSchedule.WeekStart == weekStart
                          && !dbContext.Submissions.Any(submission =>
                                 submission.PublicationId == resolvedPublicationId
                                 && submission.StudentId == student.Id)
                    orderby teacher.Name, teacher.Id, student.Name, student.Id
                    select new
                    {
                        StudentId = student.Id,
                        StudentName = student.Name,
                        student.Phone,
                        TeacherId = teacher.Id,
                        TeacherName = teacher.Name,
                        CarName = car.Name
                    };

        var rows = await query.ToListAsync();

        return rows
                   .Select(x => new ItemForFindStudentsWithoutSubmissionResponse
                   {
                       StudentId = x.StudentId.Value,
                       StudentName = x.StudentName.Value,
                       TeacherId = x.TeacherId.Value,
                       TeacherName = x.TeacherName.Value,
                       Phone = x.Phone.Value,
                       WhatsAppNumber = x.Phone.ToWhatsAppNumber()?.Value,
                       CarName = x.CarName.Value
                   })
                   .ToList();
    }

    public async Task<IdentifyStudentResponse?> GetActiveByNationalIdAsync(NationalId nationalId, DateOnly weekStart)
    {
        var resolvedWeekStart = WeekStart.Of(weekStart);

        var query = from student in dbContext.Students
                    join teacher in dbContext.Teachers
                        on student.TeacherId equals teacher.Id
                    join car in dbContext.Cars
                        on student.CarId equals car.Id
                    where student.NationalId == nationalId && student.IsActive
                    select new
                    {
                        StudentId = student.Id,
                        TeacherId = teacher.Id,
                        StudentName = student.Name.Value,
                        TeacherName = teacher.Name.Value,
                        CarName = car.Name.Value,
                        car.Transmission
                    };

        var identified = await query.FirstOrDefaultAsync();

        if (identified is null)
        {
            return null;
        }

        var studentId = identified.StudentId;

        var submissionsThisWeek = from submission in dbContext.Submissions
                                  join publication in dbContext.Publications
                                      on submission.PublicationId equals publication.Id
                                  where submission.StudentId == studentId
                                        && publication.WeekStart == resolvedWeekStart
                                  select submission;

        var savedSubmission = await submissionsThisWeek
                                        .Select(SubmissionForIdentifyStudentResponse.Selector)
                                        .FirstOrDefaultAsync();

        var slots = await dbContext
                            .WeekSchedules
                            .Where(x => x.TeacherId == identified.TeacherId && x.WeekStart == resolvedWeekStart)
                            .SelectMany(x => x.Slots)
                            .OrderBy(slot => slot.Day)
                            .ThenBy(slot => slot.Window)
                            .Select(SlotForIdentifyStudentResponse.Selector)
                            .ToListAsync();

        return new IdentifyStudentResponse
        {
            StudentName = identified.StudentName,
            TeacherName = identified.TeacherName,
            CarName = identified.CarName,
            Transmission = identified.Transmission,
            Submission = savedSubmission,
            Slots = slots
        };
    }
}
