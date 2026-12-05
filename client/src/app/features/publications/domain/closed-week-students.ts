import { whatsAppChatOnlyUrl } from './whatsapp-reminder';

export interface StudentSubmission {
    studentId: string;
    studentName: string;
    teacherId: string;
    teacherName: string;
    phone: string;
    whatsAppNumber: string | null;
    isActive: boolean;
    slotRequestCount: number;
    targetCount: number | null;
    isWithoutFlexibility: boolean;
}

export interface StudentSubmissionRow {
    studentId: string;
    studentName: string;
    phone: string;
    whatsAppUrl: string | null;
    isActive: boolean;
    slotRequestCount: number;
    targetCount: number | null;
    withoutFlexibility: boolean;
}

export interface TeacherStudentGroup {
    teacherId: string;
    teacherName: string;
    rows: StudentSubmissionRow[];
}

export interface ClosedWeekStudents {
    notSubmitted: TeacherStudentGroup[];
    submitted: TeacherStudentGroup[];
    notSubmittedCount: number;
    submittedCount: number;
    withoutFlexibilityCount: number;
}

export function closedWeekStudentsOf(items: readonly StudentSubmission[]): ClosedWeekStudents {
    const notSubmitted = items.filter((item) => item.targetCount === null);
    const submitted = items.filter((item) => item.targetCount !== null);

    return {
        notSubmitted: groupedByTeacher(notSubmitted),
        submitted: groupedByTeacher(submitted),
        notSubmittedCount: notSubmitted.length,
        submittedCount: submitted.length,
        withoutFlexibilityCount: submitted.filter((item) => item.isWithoutFlexibility).length,
    };
}

function groupedByTeacher(items: readonly StudentSubmission[]): TeacherStudentGroup[] {
    const groups: TeacherStudentGroup[] = [];

    for (const item of items) {
        const lastGroup = groups.at(-1);

        if (lastGroup?.teacherId === item.teacherId) {
            lastGroup.rows.push(rowOf(item));
            continue;
        }

        groups.push({ teacherId: item.teacherId, teacherName: item.teacherName, rows: [rowOf(item)] });
    }

    return groups;
}

function rowOf(item: StudentSubmission): StudentSubmissionRow {
    return {
        studentId: item.studentId,
        studentName: item.studentName,
        phone: item.phone,
        whatsAppUrl: item.whatsAppNumber ? whatsAppChatOnlyUrl(item.whatsAppNumber) : null,
        isActive: item.isActive,
        slotRequestCount: item.slotRequestCount,
        targetCount: item.targetCount,
        withoutFlexibility: item.isWithoutFlexibility,
    };
}
