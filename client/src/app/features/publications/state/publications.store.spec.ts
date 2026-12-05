import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationRef, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { NEVER, Observable, of, Subject, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth.service';
import { LanguageService } from '../../../core/language.service';
import { ClipboardService } from '../../../core/services/clipboard.service';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ToastService } from '../../../core/services/toast.service';
import { DayOfWeek } from '../../../shared/models/day-of-week.enum';
import { PublicationState } from '../../../shared/models/publication-state.enum';
import { SlotState } from '../../../shared/models/slot-state.enum';
import { SlotWindow } from '../../../shared/models/slot-window.enum';
import { GetPublicationDashboardResponse } from '../data/get-publication-dashboard.response';
import { ItemForFindSlotRequestsResponse } from '../data/item-for-find-slot-requests.response';
import { ItemForFindStudentSubmissionsResponse } from '../data/item-for-find-student-submissions.response';
import { ItemForFindStudentsWithoutSubmissionResponse } from '../data/item-for-find-students-without-submission.response';
import { GetPublicationResponse } from '../data/get-publication.response';
import { ItemForFindTeachersResponse } from '../data/item-for-find-teachers.response';
import { PublicationsApiService } from '../data/publications-api.service';
import { TeacherOptionsApiService } from '../data/teacher-options-api.service';
import { TeacherOption } from '../domain/teacher-option.model';
import { PublicationsStore } from './publications.store';

const HTTP_NOT_FOUND = 404;
const HTTP_INTERNAL_SERVER_ERROR = 500;

const TEACHERS: ItemForFindTeachersResponse[] = [
    { id: 'teacher-levi', name: 'Teacher Levi' },
    { id: 'teacher-cohen', name: 'Teacher Cohen' },
    { id: 'teacher-mizrahi', name: 'Teacher Mizrahi' },
];

const OPEN_PUBLICATION: GetPublicationResponse = {
    id: 'publication-1',
    weekStart: '2026-10-04',
    weekNumber: 41,
    state: PublicationState.open,
    linkToken: 'link-token',
    windowStartUtc: '2026-10-01T16:00:00Z',
    windowEndUtc: '2026-10-09T11:00:00Z',
};

const OPEN_DASHBOARD: GetPublicationDashboardResponse = {
    state: PublicationState.open,
    windowStartUtc: '2026-10-01T16:00:00Z',
    windowEndUtc: '2026-10-09T11:00:00Z',
    linkToken: 'link-token',
    studentsSubmitted: 3,
    totalPicks: 5,
    lastSubmissionAtUtc: null,
    latestExcelVersion: null,
    slotCounts: [
        {
            slotId: 'slot-a',
            day: DayOfWeek.wednesday,
            window: SlotWindow.afternoon,
            state: SlotState.open,
            requestCount: 2,
            startLocal: '15:00:00',
            endLocal: '18:00:00',
        },
        {
            slotId: 'slot-b',
            day: DayOfWeek.thursday,
            window: SlotWindow.morning,
            state: SlotState.open,
            requestCount: 1,
            startLocal: '07:00:00',
            endLocal: '12:00:00',
        },
    ],
};

const SLOT_A_REQUESTS: ItemForFindSlotRequestsResponse[] = [
    { studentId: 'student-noa', studentName: 'Noa Mizrahi', rank: 1, pickCount: 3 },
    { studentId: 'student-omer', studentName: 'Omer Biton', rank: 2, pickCount: 2 },
];

const SLOT_B_REQUESTS: ItemForFindSlotRequestsResponse[] = [
    { studentId: 'student-maya', studentName: 'Maya Cohen', rank: 3, pickCount: 3 },
];

const REMINDER_TRANSLATIONS = {
    en: { publications: { reminders: { message: 'EN {{name}}' } } },
    he: { publications: { reminders: { message: 'HE {{name}} {{link}}' } } },
};

const STUDENTS_WITHOUT_SUBMISSION: ItemForFindStudentsWithoutSubmissionResponse[] = [
    {
        studentId: 'student-noa',
        studentName: 'Noa',
        teacherId: 'teacher-a',
        teacherName: 'Teacher A',
        phone: '050-1234567',
        whatsAppNumber: '972501234567',
    },
    {
        studentId: 'student-omer',
        studentName: 'Omer',
        teacherId: 'teacher-b',
        teacherName: 'Teacher B',
        phone: '03-1234567',
        whatsAppNumber: null,
    },
];

const STUDENT_SUBMISSIONS: ItemForFindStudentSubmissionsResponse[] = [
    {
        studentId: 'student-noa',
        studentName: 'Noa',
        teacherId: 'teacher-a',
        teacherName: 'Teacher A',
        phone: '050-1234567',
        whatsAppNumber: '972501234567',
        isActive: true,
        slotRequestCount: 0,
        targetCount: null,
        isWithoutFlexibility: false,
    },
    {
        studentId: 'student-omer',
        studentName: 'Omer',
        teacherId: 'teacher-a',
        teacherName: 'Teacher A',
        phone: '052-7654321',
        whatsAppNumber: '972527654321',
        isActive: true,
        slotRequestCount: 2,
        targetCount: 2,
        isWithoutFlexibility: true,
    },
    {
        studentId: 'student-dana',
        studentName: 'Dana',
        teacherId: 'teacher-b',
        teacherName: 'Teacher B',
        phone: '03-1234567',
        whatsAppNumber: null,
        isActive: false,
        slotRequestCount: 5,
        targetCount: 3,
        isWithoutFlexibility: false,
    },
];

interface SignedInAs {
    userId: string;
    isAdministrator: boolean;
    isTeacher: boolean;
    teacherId: string | null;
}

const ADMINISTRATOR: SignedInAs = { userId: 'user-admin', isAdministrator: true, isTeacher: false, teacherId: null };
const TEACHER: SignedInAs = { userId: 'user-yael', isAdministrator: false, isTeacher: true, teacherId: 'teacher-yael' };
const TEACHER_A: SignedInAs = { userId: 'user-a', isAdministrator: false, isTeacher: true, teacherId: 'teacher-a' };
const LINKED_ADMINISTRATOR: SignedInAs = { userId: 'user-levi', isAdministrator: true, isTeacher: false, teacherId: 'teacher-levi' };

const UNLISTED_LINKED_ADMINISTRATOR: SignedInAs = {
    userId: 'user-gone',
    isAdministrator: true,
    isTeacher: false,
    teacherId: 'teacher-gone',
};

const token = signal<string | null>(null);
const userId = signal<string | null>(null);
const isAdministrator = signal(true);
const isTeacher = signal(false);
const teacherId = signal<string | null>(null);

function signIn(user: SignedInAs): void {
    token.set(`token-${user.userId}`);
    userId.set(user.userId);
    isAdministrator.set(user.isAdministrator);
    isTeacher.set(user.isTeacher);
    teacherId.set(user.teacherId);
}

function createStore(
    teachers: Observable<ItemForFindTeachersResponse[]>,
    publication: Observable<GetPublicationResponse>,
    user: SignedInAs = ADMINISTRATOR,
    api: Partial<Record<keyof PublicationsApiService, unknown>> = {},
): PublicationsStore {
    signIn(user);

    TestBed.configureTestingModule({
        providers: [
            provideZonelessChangeDetection(),
            { provide: LanguageService, useValue: { lang: signal('en'), locale: signal('en-IL') } },
            {
                provide: AuthService,
                useValue: { token, userId, isAdministrator, isTeacher, teacherId },
            },
            { provide: TeacherOptionsApiService, useValue: { findTeachers: vi.fn(() => teachers) } },
            {
                provide: PublicationsApiService,
                useValue: {
                    getByWeek: () => publication,
                    getDashboard: () => NEVER,
                    findHistory: vi.fn(() => of([])),
                    downloadExcel: vi.fn(() => of(new Blob())),
                    downloadSchoolExcel: vi.fn(() => of(new Blob())),
                    findSlotRequests: vi.fn(() => NEVER),
                    findStudentsWithoutSubmission: vi.fn(() => of([])),
                    findSchoolStudentsWithoutSubmission: vi.fn(() => of([])),
                    findStudentSubmissions: vi.fn(() => of([])),
                    findSchoolStudentSubmissions: vi.fn(() => of([])),
                    ...api,
                },
            },
            { provide: ToastService, useValue: { success: () => undefined, apiError: () => undefined } },
            { provide: ClipboardService, useValue: { copy: async () => true } },
            { provide: FileDownloadService, useValue: { download: vi.fn() } },
        ],
        imports: [
            TranslocoTestingModule.forRoot({
                langs: REMINDER_TRANSLATIONS,
                translocoConfig: { availableLangs: ['he', 'en'], defaultLang: 'en' },
                preloadLangs: false,
            }),
        ],
    });

    return TestBed.inject(PublicationsStore);
}

async function loadedStore(user: SignedInAs = ADMINISTRATOR): Promise<PublicationsStore> {
    const store = createStore(
        of(TEACHERS),
        throwError(() => new HttpErrorResponse({ status: HTTP_NOT_FOUND })),
        user,
    );
    await TestBed.inject(ApplicationRef).whenStable();

    return store;
}

describe('PublicationsStore', () => {
    it('selects the linked Teacher when an Administrator signs out and a Teacher signs in', async () => {
        //given
        const store = await loadedStore();
        expect(store.selectedTeacherId()).toBe('teacher-cohen');

        //when
        signIn(TEACHER);
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.selectedTeacherId()).toBe('teacher-yael');
        expect(store.canChooseTeacher()).toBe(false);
    });

    it('selects the first teacher by name once the teachers load', async () => {
        //given
        const store = await loadedStore();

        //expected
        expect(store.selectedTeacherId()).toBe('teacher-cohen');
    });

    it('keeps an explicitly chosen teacher', async () => {
        //given
        const store = await loadedStore();

        //when
        store.selectTeacher('teacher-levi');

        //then
        expect(store.selectedTeacherId()).toBe('teacher-levi');
    });

    it('stays loading until the teachers arrive, so an open week shows no placeholder counts', async () => {
        //given
        const store = createStore(NEVER, of(OPEN_PUBLICATION));

        //when
        await vi.waitFor(() => expect(store.publication()).toBeDefined());

        //then
        expect(store.isLoading()).toBe(true);
    });

    it('names a history download after the row week, not the week selected on the dashboard', async () => {
        //given
        const store = await loadedStore();
        const fileDownload = TestBed.inject(FileDownloadService);
        store.selectWeek('2026-10-04');

        //when
        await store.downloadExcel('publication-week-38', 'teacher-levi', '2026-09-13');

        //then
        expect(fileDownload.download).toHaveBeenCalledWith(expect.any(Blob), 'week-2026-09-13.xlsx');
    });

    it('names a dashboard download after the selected week', async () => {
        //given
        const store = await loadedStore();
        const fileDownload = TestBed.inject(FileDownloadService);
        store.selectWeek('2026-10-04');

        //when
        await store.downloadExcel('publication-1');

        //then
        expect(fileDownload.download).toHaveBeenCalledWith(expect.any(Blob), 'week-2026-10-04.xlsx');
    });

    it('names the all-teachers download of the selected week after the week', async () => {
        //given
        const store = await loadedStore();
        const fileDownload = TestBed.inject(FileDownloadService);
        store.selectWeek('2026-10-04');

        //when
        await store.downloadSchoolExcel('publication-1');

        //then
        expect(TestBed.inject(PublicationsApiService).downloadSchoolExcel).toHaveBeenCalledWith('publication-1');
        expect(fileDownload.download).toHaveBeenCalledWith(expect.any(Blob), 'week-2026-10-04-school.xlsx');
    });

    it('names an all-teachers history download after the row week', async () => {
        //given
        const store = await loadedStore();
        const fileDownload = TestBed.inject(FileDownloadService);
        store.selectWeek('2026-10-04');

        //when
        await store.downloadSchoolExcel('publication-week-38', '2026-09-13');

        //then
        expect(fileDownload.download).toHaveBeenCalledWith(expect.any(Blob), 'week-2026-09-13-school.xlsx');
    });

    it('reports the load error instead of throwing when the week fails to load', async () => {
        //given
        const store = createStore(
            of(TEACHERS),
            throwError(() => new HttpErrorResponse({ status: HTTP_INTERNAL_SERVER_ERROR })),
        );

        //when
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.publication()).toBeUndefined();
        expect(store.state()).toBeUndefined();
        expect(store.weekNumber()).toBeUndefined();
        expect(store.dashboard()).toBeUndefined();
        expect(store.loadError()).toBe('publications.loadFailed');
    });

    it('offers the Teacher picker and the lifecycle controls to an Administrator', async () => {
        //given
        const store = await loadedStore();

        //expected
        expect(store.canChooseTeacher()).toBe(true);
        expect(store.canManageLifecycle()).toBe(true);
    });

    it('never asks for the teacher list for a Teacher', async () => {
        //given
        const store = createStore(of(TEACHERS), of(OPEN_PUBLICATION), TEACHER);

        //when
        await vi.waitFor(() => expect(store.publication()).toBeDefined());

        //then
        expect(TestBed.inject(TeacherOptionsApiService).findTeachers).not.toHaveBeenCalled();
        expect(store.teachers()).toEqual([]);
        expect(store.canChooseTeacher()).toBe(false);
        expect(store.canManageLifecycle()).toBe(false);
    });

    it('selects the linked Teacher for a Teacher and ignores picking another', async () => {
        //given
        const store = createStore(of(TEACHERS), of(OPEN_PUBLICATION), TEACHER);
        await vi.waitFor(() => expect(store.publication()).toBeDefined());

        //when
        store.selectTeacher('teacher-levi');

        //then
        expect(store.selectedTeacherId()).toBe('teacher-yael');
    });

    it('downloads the linked Teacher\'s Excel workbook for a Teacher', async () => {
        //given
        const store = createStore(of(TEACHERS), of(OPEN_PUBLICATION), TEACHER);
        await vi.waitFor(() => expect(store.publication()).toBeDefined());

        //when
        await store.downloadExcel();

        //then
        expect(TestBed.inject(PublicationsApiService).downloadExcel).toHaveBeenCalledWith('publication-1', 'teacher-yael');
    });

    it('selects a linked Administrator\'s own Teacher once the teachers load', async () => {
        //given
        const store = await loadedStore(LINKED_ADMINISTRATOR);

        //expected
        expect(store.selectedTeacherId()).toBe('teacher-levi');
        expect(store.canChooseTeacher()).toBe(true);
    });

    it('keeps the query-param Teacher over the linked default', async () => {
        //given
        const store = createStore(
            of(TEACHERS),
            throwError(() => new HttpErrorResponse({ status: HTTP_NOT_FOUND })),
            LINKED_ADMINISTRATOR,
        );
        expect(store.teachers()).toEqual([]);

        //when
        store.selectTeacher('teacher-mizrahi');
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.teachers().length).toBe(3);
        expect(store.selectedTeacherId()).toBe('teacher-mizrahi');
    });

    it('keeps the query-param Teacher over the linked default when it arrives after the teachers', async () => {
        //given
        const store = await loadedStore(LINKED_ADMINISTRATOR);

        //when
        store.selectTeacher('teacher-mizrahi');
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.selectedTeacherId()).toBe('teacher-mizrahi');
    });

    it('marks the signed-in User\'s own Teacher as me', async () => {
        //given
        const expected: TeacherOption[] = [
            { id: 'teacher-cohen', name: 'Teacher Cohen', isMe: false },
            { id: 'teacher-levi', name: 'Teacher Levi', isMe: true },
            { id: 'teacher-mizrahi', name: 'Teacher Mizrahi', isMe: false },
        ];

        //when
        const store = await loadedStore(LINKED_ADMINISTRATOR);

        //then
        expect(store.teachers()).toEqual(expected);
    });

    it('loads History again when another User signs in on the same tab', async () => {
        //given
        const store = await loadedStore(ADMINISTRATOR);
        const findHistory = TestBed.inject(PublicationsApiService).findHistory as ReturnType<typeof vi.fn>;
        expect(store.history()).toEqual([]);
        expect(findHistory).toHaveBeenCalledTimes(1);

        //when
        signIn(TEACHER);
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(findHistory).toHaveBeenCalledTimes(2);
    });

    it('selects a linked Administrator\'s own Teacher after a Teacher signed out of the same tab', async () => {
        //given
        const store = await loadedStore(TEACHER);
        expect(store.selectedTeacherId()).toBe('teacher-yael');

        //when
        signIn(LINKED_ADMINISTRATOR);
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.selectedTeacherId()).toBe('teacher-levi');
    });

    it('drops the previous Administrator\'s choice when a linked Administrator signs in', async () => {
        //given
        const store = await loadedStore(ADMINISTRATOR);
        store.selectTeacher('teacher-mizrahi');

        //when
        signIn(LINKED_ADMINISTRATOR);
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.selectedTeacherId()).toBe('teacher-levi');
    });

    it('selects the first teacher by name when the linked Teacher is not listed', async () => {
        //given
        const store = await loadedStore(UNLISTED_LINKED_ADMINISTRATOR);

        //expected
        expect(store.selectedTeacherId()).toBe('teacher-cohen');
    });
});

describe('PublicationsStore slot requests', () => {
    async function openWeek(findSlotRequests: (id: string, teacher: string, slot: string) => unknown) {
        const store = createStore(of(TEACHERS), of(OPEN_PUBLICATION), ADMINISTRATOR, {
            getDashboard: () => of(OPEN_DASHBOARD),
            findSlotRequests: vi.fn(findSlotRequests),
        });
        await vi.waitFor(() => expect(store.slotCounts()).toHaveLength(2));

        return { store, api: TestBed.inject(PublicationsApiService) };
    }

    it('loads the students who requested the opened slot', async () => {
        //given
        const { store, api } = await openWeek(() => of(SLOT_A_REQUESTS));

        //when
        store.openSlotRequests('slot-a');
        await vi.waitFor(() => expect(store.slotRequests()).toHaveLength(2));

        //then
        expect(api.findSlotRequests).toHaveBeenCalledWith('publication-1', 'teacher-cohen', 'slot-a');
        expect(store.openedSlot()?.slotId).toBe('slot-a');
        expect(store.slotRequests()).toEqual(SLOT_A_REQUESTS);
        expect(store.slotRequestsAreLoading()).toBe(false);
    });

    it('forgets the opened slot when the list closes', async () => {
        //given
        const { store } = await openWeek(() => of(SLOT_A_REQUESTS));
        store.openSlotRequests('slot-a');
        await vi.waitFor(() => expect(store.slotRequests()).toHaveLength(2));

        //when
        store.closeSlotRequests();
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.openedSlot()).toBeUndefined();
        expect(store.slotRequests()).toEqual([]);
    });

    it('shows the requests of the last slot opened', async () => {
        //given
        const lateSlotA = new Subject<ItemForFindSlotRequestsResponse[]>();
        const { store, api } = await openWeek((_id, _teacher, slot) =>
            slot === 'slot-a' ? lateSlotA : of(SLOT_B_REQUESTS),
        );
        store.openSlotRequests('slot-a');
        await vi.waitFor(() =>
            expect(api.findSlotRequests).toHaveBeenCalledWith('publication-1', 'teacher-cohen', 'slot-a'),
        );

        //when
        store.openSlotRequests('slot-b');
        await vi.waitFor(() => expect(store.slotRequests()).toEqual(SLOT_B_REQUESTS));
        lateSlotA.next(SLOT_A_REQUESTS);
        lateSlotA.complete();
        await TestBed.inject(ApplicationRef).whenStable();

        //then
        expect(store.openedSlot()?.slotId).toBe('slot-b');
        expect(store.slotRequests()).toEqual(SLOT_B_REQUESTS);
    });

    it('says the list could not load', async () => {
        //given
        const { store } = await openWeek(() =>
            throwError(() => new HttpErrorResponse({ status: HTTP_INTERNAL_SERVER_ERROR })),
        );

        //when
        store.openSlotRequests('slot-a');

        //then
        await vi.waitFor(() => expect(store.slotRequestsError()).toBe('publications.slotRequests.loadFailed'));
        expect(store.slotRequests()).toEqual([]);
    });

    it('closes the opened slot when another Teacher is chosen', async () => {
        //given
        const { store } = await openWeek(() => of(SLOT_A_REQUESTS));
        store.openSlotRequests('slot-a');
        await vi.waitFor(() => expect(store.openedSlot()?.slotId).toBe('slot-a'));

        //when
        store.selectTeacher('teacher-levi');

        //then
        expect(store.openedSlot()).toBeUndefined();
    });
});

describe('PublicationsStore reminders', () => {
    const NEXT_WEEK_PUBLICATION: GetPublicationResponse = {
        ...OPEN_PUBLICATION,
        id: 'publication-2',
        weekStart: '2026-10-11',
        weekNumber: 42,
        linkToken: 'next-link-token',
    };

    function openWeek(
        user: SignedInAs = ADMINISTRATOR,
        api: Partial<Record<keyof PublicationsApiService, unknown>> = {},
    ) {
        const store = createStore(of(TEACHERS), of(OPEN_PUBLICATION), user, {
            findSchoolStudentsWithoutSubmission: vi.fn(() => of(STUDENTS_WITHOUT_SUBMISSION)),
            findStudentsWithoutSubmission: vi.fn(() => of([STUDENTS_WITHOUT_SUBMISSION[0]])),
            ...api,
        });

        return { store, api: TestBed.inject(PublicationsApiService) };
    }

    function namesOf(store: PublicationsStore): string[] {
        return store.reminderRows().map((row) => row.studentName);
    }

    it('loads every teacher\'s students for an administrator while open', async () => {
        //given
        const { store, api } = openWeek();

        //when
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(2));

        //then
        expect(api.findSchoolStudentsWithoutSubmission).toHaveBeenCalledTimes(1);
        expect(api.findSchoolStudentsWithoutSubmission).toHaveBeenCalledWith('publication-1');
        expect(api.findStudentsWithoutSubmission).not.toHaveBeenCalled();
        expect(store.reminderRows().map((row) => [row.studentName, row.teacherName])).toEqual([
            ['Noa', 'Teacher A'],
            ['Omer', 'Teacher B'],
        ]);
    });

    it('loads only the teacher\'s own students for a teacher', async () => {
        //given
        const { store, api } = openWeek(TEACHER_A);

        //when
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(1));

        //then
        expect(api.findStudentsWithoutSubmission).toHaveBeenCalledTimes(1);
        expect(api.findStudentsWithoutSubmission).toHaveBeenCalledWith('publication-1', 'teacher-a');
        expect(api.findSchoolStudentsWithoutSubmission).not.toHaveBeenCalled();
        expect(namesOf(store)).toEqual(['Noa']);
    });

    it('loads no reminder list unless the publication is open', async () => {
        for (const state of [PublicationState.draft, PublicationState.published, PublicationState.closed]) {
            //given
            TestBed.resetTestingModule();
            const { store, api } = openWeek(ADMINISTRATOR, {
                getByWeek: () => of({ ...OPEN_PUBLICATION, state }),
                getDashboard: () => of({ ...OPEN_DASHBOARD, state }),
            });

            //when
            await vi.waitFor(() => expect(store.state()).toBe(state));
            await TestBed.inject(ApplicationRef).whenStable();

            //then
            expect(api.findSchoolStudentsWithoutSubmission).not.toHaveBeenCalled();
            expect(api.findStudentsWithoutSubmission).not.toHaveBeenCalled();
            expect(store.reminderRows()).toEqual([]);
        }
    });

    it('narrows the administrator\'s list to one teacher and back to all', async () => {
        //given
        const { store, api } = openWeek();
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(2));

        //when
        store.selectReminderTeacher('teacher-b');

        //then
        expect(store.reminderTeacherId()).toBe('teacher-b');
        expect(namesOf(store)).toEqual(['Omer']);

        //when
        store.selectReminderTeacher(null);

        //then
        expect(store.reminderTeacherId()).toBeNull();
        expect(namesOf(store)).toEqual(['Noa', 'Omer']);
        expect(api.findSchoolStudentsWithoutSubmission).toHaveBeenCalledTimes(1);
    });

    it('resets the teacher filter when the week changes', async () => {
        //given
        const { store } = openWeek(ADMINISTRATOR, {
            getByWeek: (week: string) =>
                of(week === NEXT_WEEK_PUBLICATION.weekStart ? NEXT_WEEK_PUBLICATION : OPEN_PUBLICATION),
        });
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(2));
        store.selectReminderTeacher('teacher-b');

        //when
        store.selectWeek(NEXT_WEEK_PUBLICATION.weekStart);
        await vi.waitFor(() => expect(store.publication()?.id).toBe('publication-2'));

        //then
        expect(store.reminderTeacherId()).toBeNull();
    });

    it('writes the message in Hebrew when the UI is English', async () => {
        //given
        const { store } = openWeek();

        //when
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(2));

        //then
        const url = store.reminderRows()[0].whatsAppUrl ?? '';
        const prefix = 'https://wa.me/972501234567?text=';
        expect(url.startsWith(prefix)).toBe(true);
        expect(decodeURIComponent(url.slice(prefix.length))).toBe('HE Noa ' + store.shareLink());
    });

    it('gives no link to a student without a WhatsApp number', async () => {
        //given
        const { store } = openWeek();

        //when
        await vi.waitFor(() => expect(store.reminderRows()).toHaveLength(2));

        //then
        expect(store.reminderRows()[1]).toEqual({
            studentId: 'student-omer',
            studentName: 'Omer',
            teacherName: 'Teacher B',
            phone: '03-1234567',
            whatsAppUrl: null,
        });
    });

    it('reports a failed reminder list', async () => {
        //given
        const { store } = openWeek(ADMINISTRATOR, {
            findSchoolStudentsWithoutSubmission: vi.fn(() =>
                throwError(() => new HttpErrorResponse({ status: HTTP_INTERNAL_SERVER_ERROR })),
            ),
        });

        //when
        await vi.waitFor(() => expect(store.remindersError()).toBe('publications.reminders.loadFailed'));

        //then
        expect(store.reminderRows()).toEqual([]);
        expect(store.remindersAreLoading()).toBe(false);
    });

    it('reports a failed reminder list when the Hebrew message cannot load', async () => {
        //given
        const { store } = openWeek();
        vi.spyOn(TestBed.inject(TranslocoService), 'load').mockReturnValue(
            throwError(() => new HttpErrorResponse({ status: HTTP_INTERNAL_SERVER_ERROR })),
        );

        //when
        await vi.waitFor(() => expect(store.remindersError()).toBe('publications.reminders.loadFailed'));

        //then
        expect(store.reminderRows()).toEqual([]);
        expect(store.remindersAreLoading()).toBe(false);
    });
});

describe('PublicationsStore closed-week students', () => {
    const CLOSED_PUBLICATION: GetPublicationResponse = { ...OPEN_PUBLICATION, state: PublicationState.closed };

    const NEXT_WEEK_CLOSED_PUBLICATION: GetPublicationResponse = {
        ...CLOSED_PUBLICATION,
        id: 'publication-2',
        weekStart: '2026-10-11',
        weekNumber: 42,
    };

    function closedWeek(
        user: SignedInAs = ADMINISTRATOR,
        api: Partial<Record<keyof PublicationsApiService, unknown>> = {},
    ) {
        const store = createStore(of(TEACHERS), of(CLOSED_PUBLICATION), user, {
            getDashboard: () => of({ ...OPEN_DASHBOARD, state: PublicationState.closed }),
            findSchoolStudentSubmissions: vi.fn(() => of(STUDENT_SUBMISSIONS)),
            findStudentSubmissions: vi.fn(() => of(STUDENT_SUBMISSIONS.slice(0, 2))),
            ...api,
        });

        return { store, api: TestBed.inject(PublicationsApiService) };
    }

    function teacherIdsOf(store: PublicationsStore): string[] {
        const students = store.closedWeekStudents();

        return [...(students?.notSubmitted ?? []), ...(students?.submitted ?? [])].map((group) => group.teacherId);
    }

    it('loads the school list while the publication is closed, for an administrator', async () => {
        //given
        const { store, api } = closedWeek();

        //when
        await vi.waitFor(() => expect(store.closedWeekStudents()).not.toBeNull());

        //then
        expect(api.findSchoolStudentSubmissions).toHaveBeenCalledTimes(1);
        expect(api.findSchoolStudentSubmissions).toHaveBeenCalledWith('publication-1');
        expect(api.findStudentSubmissions).not.toHaveBeenCalled();
        expect(store.closedWeekStudents()).toMatchObject({
            notSubmittedCount: 1,
            submittedCount: 2,
            withoutFlexibilityCount: 1,
        });
        expect(store.closedWeekIsLoading()).toBe(false);
        expect(store.closedWeekError()).toBeNull();
    });

    it('loads the own list while closed, for a teacher-role user', async () => {
        //given
        const { store, api } = closedWeek(TEACHER_A);

        //when
        await vi.waitFor(() => expect(store.closedWeekStudents()).not.toBeNull());

        //then
        expect(api.findStudentSubmissions).toHaveBeenCalledTimes(1);
        expect(api.findStudentSubmissions).toHaveBeenCalledWith('publication-1', 'teacher-a');
        expect(api.findSchoolStudentSubmissions).not.toHaveBeenCalled();
        expect(store.closedWeekStudents()?.submittedCount).toBe(1);
    });

    it('does not load the list while the publication is open', async () => {
        for (const state of [PublicationState.draft, PublicationState.published, PublicationState.open]) {
            //given
            TestBed.resetTestingModule();
            const { store, api } = closedWeek(ADMINISTRATOR, {
                getByWeek: () => of({ ...OPEN_PUBLICATION, state }),
                getDashboard: () => of({ ...OPEN_DASHBOARD, state }),
            });

            //when
            await vi.waitFor(() => expect(store.state()).toBe(state));
            await TestBed.inject(ApplicationRef).whenStable();

            //then
            expect(api.findSchoolStudentSubmissions).not.toHaveBeenCalled();
            expect(api.findStudentSubmissions).not.toHaveBeenCalled();
            expect(store.closedWeekStudents()).toBeNull();
        }
    });

    it('filters to one teacher and back', async () => {
        //given
        const { store, api } = closedWeek();
        await vi.waitFor(() => expect(store.closedWeekStudents()).not.toBeNull());

        //when
        store.selectClosedWeekTeacher('teacher-b');

        //then
        expect(store.closedWeekTeacherId()).toBe('teacher-b');
        expect(teacherIdsOf(store)).toEqual(['teacher-b']);
        expect(store.closedWeekStudents()?.notSubmittedCount).toBe(0);

        //when
        store.selectClosedWeekTeacher(null);

        //then
        expect(store.closedWeekTeacherId()).toBeNull();
        expect(teacherIdsOf(store)).toEqual(['teacher-a', 'teacher-a', 'teacher-b']);
        expect(api.findSchoolStudentSubmissions).toHaveBeenCalledTimes(1);
    });

    it('ignores the teacher filter for a teacher-role user', async () => {
        //given
        const { store } = closedWeek(TEACHER_A);
        await vi.waitFor(() => expect(store.closedWeekStudents()).not.toBeNull());

        //when
        store.selectClosedWeekTeacher('teacher-b');

        //then
        expect(store.closedWeekTeacherId()).toBeNull();
        expect(teacherIdsOf(store)).toEqual(['teacher-a', 'teacher-a']);
    });

    it('resets the filter when the publication changes', async () => {
        //given
        const { store } = closedWeek(ADMINISTRATOR, {
            getByWeek: (week: string) =>
                of(week === NEXT_WEEK_CLOSED_PUBLICATION.weekStart ? NEXT_WEEK_CLOSED_PUBLICATION : CLOSED_PUBLICATION),
        });
        await vi.waitFor(() => expect(store.closedWeekStudents()).not.toBeNull());
        store.selectClosedWeekTeacher('teacher-b');

        //when
        store.selectWeek(NEXT_WEEK_CLOSED_PUBLICATION.weekStart);
        await vi.waitFor(() => expect(store.publication()?.id).toBe('publication-2'));

        //then
        expect(store.closedWeekTeacherId()).toBeNull();
    });

    it('reports a load failure', async () => {
        //given
        const { store } = closedWeek(ADMINISTRATOR, {
            findSchoolStudentSubmissions: vi.fn(() =>
                throwError(() => new HttpErrorResponse({ status: HTTP_INTERNAL_SERVER_ERROR })),
            ),
        });

        //when
        await vi.waitFor(() => expect(store.closedWeekError()).toBe('publications.closedWeek.loadFailed'));

        //then
        expect(store.closedWeekStudents()).toBeNull();
        expect(store.closedWeekIsLoading()).toBe(false);
    });
});
