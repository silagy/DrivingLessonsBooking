import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { providePrimeNG } from 'primeng/config';
import en from '../../../../../../../public/i18n/en.json';
import he from '../../../../../../../public/i18n/he.json';
import { ClosedWeekStudents, StudentSubmissionRow } from '../../../domain/closed-week-students';
import { TeacherOption } from '../../../domain/teacher-option.model';
import { ClosedWeekStudentsComponent } from './closed-week-students.component';

const DATA_AS_OF = '5 Nov 2026, 08:15';

const NOA: StudentSubmissionRow = {
    studentId: 'student-noa',
    studentName: 'Noa Sample',
    phone: '050-1234567',
    whatsAppUrl: 'https://wa.me/972501234567',
    isActive: true,
    slotRequestCount: 0,
    targetCount: null,
    withoutFlexibility: false,
};

const OMER: StudentSubmissionRow = {
    studentId: 'student-omer',
    studentName: 'Omer Sample',
    phone: '03-6123456',
    whatsAppUrl: null,
    isActive: true,
    slotRequestCount: 0,
    targetCount: null,
    withoutFlexibility: false,
};

const MAYA: StudentSubmissionRow = {
    studentId: 'student-maya',
    studentName: 'Maya Sample',
    phone: '050-8812406',
    whatsAppUrl: 'https://wa.me/972508812406',
    isActive: true,
    slotRequestCount: 2,
    targetCount: 2,
    withoutFlexibility: true,
};

const NOY: StudentSubmissionRow = {
    studentId: 'student-noy',
    studentName: 'Noy Sample',
    phone: '054-7730215',
    whatsAppUrl: 'https://wa.me/972547730215',
    isActive: true,
    slotRequestCount: 3,
    targetCount: 3,
    withoutFlexibility: false,
};

const SHIRA: StudentSubmissionRow = {
    studentId: 'student-shira',
    studentName: 'Shira Sample',
    phone: '058-6640192',
    whatsAppUrl: 'https://wa.me/972586640192',
    isActive: false,
    slotRequestCount: 7,
    targetCount: 4,
    withoutFlexibility: false,
};

const TAL: StudentSubmissionRow = {
    studentId: 'student-tal',
    studentName: 'Tal Sample',
    phone: '052-3318804',
    whatsAppUrl: 'https://wa.me/972523318804',
    isActive: true,
    slotRequestCount: 1,
    targetCount: 1,
    withoutFlexibility: true,
};

const ONE_OF_EACH: ClosedWeekStudents = {
    notSubmitted: [{ teacherId: 't1', teacherName: 'Teacher Levi', rows: [NOA] }],
    submitted: [{ teacherId: 't1', teacherName: 'Teacher Levi', rows: [TAL] }],
    notSubmittedCount: 1,
    submittedCount: 1,
    withoutFlexibilityCount: 1,
};

const STUDENTS: ClosedWeekStudents = {
    notSubmitted: [{ teacherId: 't1', teacherName: 'Teacher Levi', rows: [NOA, OMER] }],
    submitted: [
        { teacherId: 't1', teacherName: 'Teacher Levi', rows: [MAYA, NOY] },
        { teacherId: 't2', teacherName: 'Teacher Avraham', rows: [SHIRA] },
    ],
    notSubmittedCount: 2,
    submittedCount: 3,
    withoutFlexibilityCount: 1,
};

const TEACHERS: TeacherOption[] = [
    { id: 't1', name: 'Teacher Levi', isMe: false },
    { id: 't2', name: 'Teacher Avraham', isMe: false },
];

interface SectionOptions {
    students?: ClosedWeekStudents | null;
    isLoading?: boolean;
    errorKey?: string | null;
    showTeacherFilter?: boolean;
    selectedTeacherId?: string | null;
    lang?: 'he' | 'en';
}

async function render(options: SectionOptions): Promise<ComponentFixture<ClosedWeekStudentsComponent>> {
    TestBed.configureTestingModule({
        imports: [
            ClosedWeekStudentsComponent,
            TranslocoTestingModule.forRoot({
                langs: { he, en },
                translocoConfig: { availableLangs: ['he', 'en'], defaultLang: options.lang ?? 'he' },
            }),
        ],
        providers: [provideZonelessChangeDetection(), providePrimeNG()],
    });

    const fixture = TestBed.createComponent(ClosedWeekStudentsComponent);
    fixture.componentRef.setInput('students', options.students === undefined ? STUDENTS : options.students);
    fixture.componentRef.setInput('isLoading', options.isLoading ?? false);
    fixture.componentRef.setInput('errorKey', options.errorKey ?? null);
    fixture.componentRef.setInput('showTeacherFilter', options.showTeacherFilter ?? true);
    fixture.componentRef.setInput('teachers', TEACHERS);
    fixture.componentRef.setInput('selectedTeacherId', options.selectedTeacherId ?? null);
    fixture.componentRef.setInput('dataAsOf', DATA_AS_OF);
    await fixture.whenStable();

    return fixture;
}

function host(fixture: ComponentFixture<ClosedWeekStudentsComponent>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
}

function textOf(element: Element | null | undefined): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function rowOf(fixture: ComponentFixture<ClosedWeekStudentsComponent>, name: string): HTMLElement | undefined {
    return Array.from(host(fixture).querySelectorAll<HTMLElement>('li')).find((row) => row.textContent?.includes(name));
}

function foldButton(fixture: ComponentFixture<ClosedWeekStudentsComponent>): HTMLButtonElement {
    return host(fixture).querySelector<HTMLButtonElement>('h3 button')!;
}

async function unfold(fixture: ComponentFixture<ClosedWeekStudentsComponent>): Promise<void> {
    foldButton(fixture).click();
    await fixture.whenStable();
}

describe('ClosedWeekStudentsComponent', () => {
    beforeEach(() => {
        Object.defineProperty(globalThis, 'matchMedia', {
            configurable: true,
            value: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
        });
    });

    it('titles the section with every student it counts', async () => {
        //given
        const fixture = await render({});

        //when
        const title = host(fixture).querySelector('h2');

        //then
        expect(textOf(title)).toBe('התלמידים השבוע (5)');
    });

    it('shows the not-submitted group open and the submitted group folded', async () => {
        //given
        const fixture = await render({});

        //when
        const headings = Array.from(host(fixture).querySelectorAll('h3')).map(textOf);

        //then
        expect(headings).toEqual(['לא הגישו (2)', 'הגישו (3)']);
        expect(rowOf(fixture, NOA.studentName)).toBeDefined();
        expect(rowOf(fixture, OMER.studentName)).toBeDefined();
        expect(textOf(rowOf(fixture, NOA.studentName))).toContain('לא נשלחו שיעורים אפשריים');
        expect(foldButton(fixture).getAttribute('aria-expanded')).toBe('false');
        expect(rowOf(fixture, MAYA.studentName)).toBeUndefined();
    });

    it('points the fold at the submitted list', async () => {
        //given
        const fixture = await render({});

        //when
        const controls = foldButton(fixture).getAttribute('aria-controls');

        //then
        expect(controls).toBeTruthy();
        expect(host(fixture).querySelector(`#${controls}`)).not.toBeNull();
    });

    it('unfolds the submitted group on click', async () => {
        //given
        const fixture = await render({});

        //when
        await unfold(fixture);

        //then
        expect(foldButton(fixture).getAttribute('aria-expanded')).toBe('true');
        expect(textOf(rowOf(fixture, NOY.studentName))).toContain('3 שיעורים אפשריים · 3 מבוקשים');
        expect(textOf(rowOf(fixture, SHIRA.studentName))).toContain('7 שיעורים אפשריים · 4 מבוקשים');
    });

    it('marks a student without flexibility', async () => {
        //given
        const fixture = await render({});

        //when
        await unfold(fixture);
        const flagged = rowOf(fixture, MAYA.studentName)!;
        const roomy = rowOf(fixture, NOY.studentName)!;
        const tag = flagged.querySelector('[title]');

        //then
        expect(textOf(tag)).toBe('בלי גמישות');
        expect(tag?.getAttribute('title')).toBe('ביקשו 2 שיעורים ונתנו רק 2 שיעורים אפשריים');
        expect(flagged.classList).toContain('closed-week__row--flagged');
        expect(roomy.textContent).not.toContain('בלי גמישות');
        expect(roomy.classList).not.toContain('closed-week__row--flagged');
    });

    it('words a one-of-one student in the singular, as whole phrases', async () => {
        //given
        const fixture = await render({ students: ONE_OF_EACH });

        //when
        await unfold(fixture);
        const row = rowOf(fixture, TAL.studentName)!;

        //then
        expect(textOf(row.querySelector('.closed-week__counts > span'))).toBe('שיעור אפשרי אחד · מבוקש אחד');
        expect(row.querySelector('[title]')?.getAttribute('title')).toBe('ביקשו שיעור אחד ונתנו רק שיעור אפשרי אחד');
    });

    it('words a one-of-one student and the summary in the English singular', async () => {
        //given
        const fixture = await render({ students: ONE_OF_EACH, lang: 'en' });

        //when
        await unfold(fixture);
        const row = rowOf(fixture, TAL.studentName)!;

        //then
        expect(textOf(row.querySelector('.closed-week__counts > span'))).toBe('1 possible lesson · 1 requested');
        expect(row.querySelector('[title]')?.getAttribute('title')).toBe(
            'Asked for 1 lesson and gave only 1 possible lesson',
        );
        expect(textOf(host(fixture).querySelector('h2 + p'))).toBe(
            `1 didn't submit, 1 submitted, with no flexibility · as of ${DATA_AS_OF}`,
        );
    });

    it('marks an inactive submitted student', async () => {
        //given
        const fixture = await render({});

        //when
        await unfold(fixture);

        //then
        expect(textOf(rowOf(fixture, SHIRA.studentName))).toContain('לא פעיל');
        expect(textOf(rowOf(fixture, NOY.studentName))).not.toContain('לא פעיל');
    });

    it('links the phone to WhatsApp only when there is a number', async () => {
        //given
        const fixture = await render({});

        //when
        const link = rowOf(fixture, NOA.studentName)!.querySelector('a');
        const landline = rowOf(fixture, OMER.studentName)!;

        //then
        expect(link?.getAttribute('href')).toBe('https://wa.me/972501234567');
        expect(link?.getAttribute('target')).toBe('_blank');
        expect(link?.getAttribute('rel')).toBe('noopener');
        expect(link?.getAttribute('aria-label')).toBe(`פתיחת צ׳אט בוואטסאפ עם ${NOA.studentName}`);
        expect(landline.querySelector('a')).toBeNull();
        expect(textOf(landline.querySelector('bdi[dir="ltr"]'))).toBe(OMER.phone);
    });

    it('shows teacher sub-headings only when the filter is on all teachers for an administrator', async () => {
        //given
        const allTeachers = await render({ showTeacherFilter: true, selectedTeacherId: null });
        await unfold(allTeachers);
        const subHeadings = Array.from(host(allTeachers).querySelectorAll('h4'))
            .map((heading) => Array.from(heading.children).map(textOf));

        //then
        expect(subHeadings).toEqual([['Teacher Levi', '2'], ['Teacher Levi', '2'], ['Teacher Avraham', '1']]);

        //given
        TestBed.resetTestingModule();
        const oneTeacher = await render({ showTeacherFilter: true, selectedTeacherId: 't1' });
        await unfold(oneTeacher);

        //then
        expect(host(oneTeacher).querySelector('h4')).toBeNull();

        //given
        TestBed.resetTestingModule();
        const teacherRole = await render({ showTeacherFilter: false });
        await unfold(teacherRole);

        //then
        expect(host(teacherRole).querySelector('h4')).toBeNull();
        expect(host(teacherRole).querySelector('p-select')).toBeNull();
    });

    it('sums up the groups and those without flexibility', async () => {
        //given
        const fixture = await render({});

        //when
        const summary = host(fixture).querySelector('h2 + p');

        //then
        expect(textOf(summary)).toBe(`2 לא הגישו, 3 הגישו, מהם 1 בלי גמישות · נכון ל-${DATA_AS_OF}`);
    });

    it('uses the short summary when nobody is without flexibility', async () => {
        //given
        const fixture = await render({ students: { ...STUDENTS, withoutFlexibilityCount: 0 } });

        //when
        const summary = host(fixture).querySelector('h2 + p');

        //then
        expect(textOf(summary)).toBe(`2 לא הגישו, 3 הגישו · נכון ל-${DATA_AS_OF}`);
    });

    it('sums up a single not-submitted and a single submitted student in the singular', async () => {
        //given
        const fixture = await render({ students: ONE_OF_EACH });

        //when
        const summary = host(fixture).querySelector('h2 + p');

        //then
        expect(textOf(summary)).toBe(`1 לא הגיש, 1 הגיש, בלי גמישות · נכון ל-${DATA_AS_OF}`);
    });

    it('sums up a single not-submitted student in the singular beside many submitted', async () => {
        //given
        const fixture = await render({
            students: { ...STUDENTS, notSubmittedCount: 1, withoutFlexibilityCount: 0 },
        });

        //when
        const summary = host(fixture).querySelector('h2 + p');

        //then
        expect(textOf(summary)).toBe(`1 לא הגיש, 3 הגישו · נכון ל-${DATA_AS_OF}`);
    });

    it('says everyone submitted when the not-submitted group is empty', async () => {
        //given
        const fixture = await render({ students: { ...STUDENTS, notSubmitted: [], notSubmittedCount: 0 } });

        //when
        const headings = Array.from(host(fixture).querySelectorAll('h3')).map(textOf);

        //then
        expect(host(fixture).textContent).toContain('כל התלמידים הגישו.');
        expect(headings).toEqual(['הגישו (3)']);
        expect(foldButton(fixture).getAttribute('aria-expanded')).toBe('false');
    });

    it('says there are no students when both groups are empty', async () => {
        //given
        const fixture = await render({
            students: {
                notSubmitted: [],
                submitted: [],
                notSubmittedCount: 0,
                submittedCount: 0,
                withoutFlexibilityCount: 0,
            },
        });

        //then
        expect(host(fixture).textContent).toContain('אין תלמידים לשבוע הזה.');
        expect(host(fixture).querySelector('h3')).toBeNull();
        expect(host(fixture).textContent).not.toContain('כל התלמידים הגישו.');
    });

    it('shows a spinner while loading', async () => {
        //given
        const fixture = await render({ students: null, isLoading: true });

        //then
        expect(textOf(host(fixture).querySelector('h2'))).toBe('התלמידים השבוע');
        expect(host(fixture).querySelector('p-progressspinner')).not.toBeNull();
        expect(host(fixture).querySelector('li')).toBeNull();
    });

    it('shows the load error as an alert', async () => {
        //given
        const fixture = await render({ students: null, errorKey: 'publications.closedWeek.loadFailed' });

        //when
        const alert = host(fixture).querySelector('[role="alert"]');

        //then
        expect(textOf(alert)).toBe('טעינת הרשימה נכשלה. רעננו את הדף.');
        expect(host(fixture).querySelector('li')).toBeNull();
    });

    it('emits null when all teachers is chosen', async () => {
        //given
        const fixture = await render({ selectedTeacherId: 't1' });
        const filtered: (string | null)[] = [];
        fixture.componentInstance.teacherFiltered.subscribe((teacherId) => filtered.push(teacherId));

        //when
        host(fixture).querySelector<HTMLElement>('.p-select')?.click();
        await fixture.whenStable();
        const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
        options[0]?.click();

        //then
        expect(textOf(options[0])).toBe('כל המורים');
        expect(filtered).toEqual([null]);
    });
});
