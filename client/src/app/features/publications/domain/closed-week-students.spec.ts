import { closedWeekStudentsOf, StudentSubmission } from './closed-week-students';

function item(
    studentName: string,
    teacherId: string,
    slotRequestCount: number,
    targetCount: number | null,
    whatsAppNumber: string | null = null,
    isWithoutFlexibility = false,
): StudentSubmission {
    return {
        studentId: `student-${studentName}`,
        studentName,
        teacherId,
        teacherName: `Teacher ${teacherId}`,
        phone: '050-1234567',
        whatsAppNumber,
        isActive: true,
        slotRequestCount,
        targetCount,
        isWithoutFlexibility,
    };
}

const ITEMS: StudentSubmission[] = [
    item('Noa', 't1', 0, null),
    item('Dana', 't2', 0, null),
    item('Omer', 't1', 2, 2, null, true),
];

function namesByTeacher(groups: { teacherId: string; rows: { studentName: string }[] }[]): [string, string[]][] {
    return groups.map((group) => [group.teacherId, group.rows.map((row) => row.studentName)]);
}

describe('closedWeekStudentsOf', () => {
    it('puts not-submitted students in their own group, in API order', () => {
        //given
        const items = ITEMS;

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(namesByTeacher(students.notSubmitted)).toEqual([
            ['t1', ['Noa']],
            ['t2', ['Dana']],
        ]);
        expect(namesByTeacher(students.submitted)).toEqual([['t1', ['Omer']]]);
        expect(students.submitted[0].teacherName).toBe('Teacher t1');
    });

    it('groups consecutive students of one teacher together', () => {
        //given
        const items = [item('Avi', 't1', 1, 3), item('Bat', 't1', 2, 3), item('Gal', 't2', 4, 3)];

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(namesByTeacher(students.submitted)).toEqual([
            ['t1', ['Avi', 'Bat']],
            ['t2', ['Gal']],
        ]);
        expect(students.notSubmitted).toEqual([]);
    });

    it('keeps each teacher in one group when two teachers share a name and their rows interleave', () => {
        //given
        const sameName = (studentItem: StudentSubmission): StudentSubmission => ({
            ...studentItem,
            teacherName: 'Teacher Cohen',
        });
        const items = [
            sameName(item('Avi', 't1', 3, 3)),
            sameName(item('Bat', 't2', 4, 3)),
            sameName(item('Gal', 't1', 5, 3)),
        ];

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(namesByTeacher(students.submitted)).toEqual([
            ['t1', ['Avi', 'Gal']],
            ['t2', ['Bat']],
        ]);
    });

    it('counts each group and the students without flexibility', () => {
        //given
        const items = ITEMS;

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(students.notSubmittedCount).toBe(2);
        expect(students.submittedCount).toBe(1);
        expect(students.withoutFlexibilityCount).toBe(1);
        expect(students.submitted[0].rows[0].withoutFlexibility).toBe(true);
        expect(students.notSubmitted[0].rows[0].withoutFlexibility).toBe(false);
    });

    it('marks a row without flexibility from the flag the API decided, not from the counts', () => {
        //given
        const items = [item('Avi', 't1', 1, 1, null, false), item('Bat', 't1', 3, 3, null, true)];

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(students.submitted[0].rows.map((row) => row.withoutFlexibility)).toEqual([false, true]);
        expect(students.withoutFlexibilityCount).toBe(1);
    });

    it('builds a WhatsApp chat link only when there is a number', () => {
        //given
        const items = [item('Noa', 't1', 0, null, '972501234567'), item('Omer', 't1', 2, 3)];

        //when
        const students = closedWeekStudentsOf(items);

        //then
        expect(students.notSubmitted[0].rows[0]).toEqual({
            studentId: 'student-Noa',
            studentName: 'Noa',
            phone: '050-1234567',
            whatsAppUrl: 'https://wa.me/972501234567',
            isActive: true,
            slotRequestCount: 0,
            targetCount: null,
            withoutFlexibility: false,
        });
        expect(students.submitted[0].rows[0].whatsAppUrl).toBeNull();
    });
});
