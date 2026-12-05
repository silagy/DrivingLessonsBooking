export interface ItemForFindStudentSubmissionsResponse {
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
