import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgModel } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { providePrimeNG } from 'primeng/config';
import { DialogService } from 'primeng/dynamicdialog';
import { Subject } from 'rxjs';
import { LanguageService } from '../../../../../core/language.service';
import { DayOfWeek } from '../../../../../shared/models/day-of-week.enum';
import { PublicationState } from '../../../../../shared/models/publication-state.enum';
import { SlotState } from '../../../../../shared/models/slot-state.enum';
import { SlotWindow } from '../../../../../shared/models/slot-window.enum';
import { SlotRequestsDialog } from '../../dialogs/slot-requests/slot-requests.dialog';
import { PublicationsStore } from '../../../state/publications.store';
import { PublicationsDashboardPage } from './publications-dashboard.page';

const SHARE_LINK = 'https://school.example/s/link-token';
const WEEK_START = '2026-10-04';
const WEEK_LABEL = '4 Oct - 9 Oct 2026';

function fakeStore(overrides: Record<string, unknown>) {
    return {
        teachers: signal([{ id: 'teacher-cohen', name: 'Teacher Cohen', isMe: false }]),
        selectedTeacherId: signal('teacher-cohen'),
        weekNumber: signal(41),
        weekChoices: signal([{ weekStart: WEEK_START, label: WEEK_LABEL }]),
        selectedWeekStart: signal(WEEK_START),
        weekLabel: signal(WEEK_LABEL),
        state: signal<PublicationState | undefined>(PublicationState.open),
        publication: signal({
            id: 'publication-1',
            weekStart: WEEK_START,
            weekNumber: 41,
            state: PublicationState.open,
            linkToken: 'link-token',
            windowStartUtc: '2026-10-01T16:00:00Z',
            windowEndUtc: '2026-10-09T11:00:00Z',
        }),
        hasPublication: signal(true),
        isLoading: signal(false),
        loadError: signal<string | undefined>(undefined),
        dashboard: signal(undefined),
        shareLink: signal(SHARE_LINK),
        dataAsOf: signal(''),
        slotCounts: signal([]),
        windowTimes: signal({}),
        canChooseTeacher: signal(true),
        canManageLifecycle: signal(true),
        selectTeacher: () => undefined,
        selectWeek: () => undefined,
        copyLink: async () => undefined,
        refresh: () => undefined,
        downloadExcel: async () => undefined,
        downloadSchoolExcel: vi.fn(async () => undefined),
        openedSlot: signal(undefined),
        slotRequests: signal([]),
        slotRequestsAreLoading: signal(false),
        slotRequestsError: signal(null),
        openSlotRequests: vi.fn(),
        closeSlotRequests: vi.fn(),
        reminderRows: signal([]),
        remindersAreLoading: signal(false),
        remindersError: signal(null),
        reminderTeacherId: signal(null),
        selectReminderTeacher: vi.fn(),
        closedWeekStudents: signal(null),
        closedWeekIsLoading: signal(false),
        closedWeekError: signal(null),
        closedWeekTeacherId: signal(null),
        selectClosedWeekTeacher: vi.fn(),
        ...overrides,
    };
}

async function render(store: ReturnType<typeof fakeStore>): Promise<HTMLElement> {
    const fixture = await renderFixture(store);

    return fixture.nativeElement as HTMLElement;
}

async function renderFixture(
    store: ReturnType<typeof fakeStore>,
    dialogs?: { open: ReturnType<typeof vi.fn> },
): Promise<ComponentFixture<PublicationsDashboardPage>> {
    TestBed.configureTestingModule({
        imports: [
            PublicationsDashboardPage,
            TranslocoTestingModule.forRoot({
                langs: { en: {} },
                translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
            }),
        ],
        providers: [
            provideZonelessChangeDetection(),
            provideRouter([]),
            providePrimeNG(),
            { provide: PublicationsStore, useValue: store },
            { provide: LanguageService, useValue: { lang: signal('en'), locale: signal('en-IL') } },
        ],
    });

    if (dialogs) {
        TestBed.overrideComponent(PublicationsDashboardPage, {
            set: { providers: [{ provide: DialogService, useValue: dialogs }] },
        });
    }

    const fixture = TestBed.createComponent(PublicationsDashboardPage);
    await fixture.whenStable();

    return fixture;
}

function weekPickerModel(fixture: ComponentFixture<PublicationsDashboardPage>): NgModel {
    const weekPicker = fixture.debugElement
        .queryAll(By.directive(NgModel))
        .find((element) => (element.nativeElement as HTMLElement).matches('.week-heading__week-select'));

    return weekPicker!.injector.get(NgModel);
}

function buttonLabels(page: HTMLElement): string[] {
    return Array.from(page.querySelectorAll('.dashboard__actions .p-button-label')).map(
        (label) => label.textContent?.trim() ?? '',
    );
}

function buttonNamed(page: HTMLElement, label: string): HTMLButtonElement {
    const labels = Array.from(page.querySelectorAll('.dashboard__actions .p-button-label'));
    const match = labels.find((candidate) => candidate.textContent?.trim() === label);

    return match!.closest('button')!;
}

const AS_TEACHER = { canChooseTeacher: signal(false), canManageLifecycle: signal(false) };

describe('PublicationsDashboardPage', () => {
    it('shows the share link while the week is open', async () => {
        //given
        const store = fakeStore({});

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.share-link__value')?.textContent?.trim()).toBe(SHARE_LINK);
    });

    it('does not offer the share link once the week is closed', async () => {
        //given
        const store = fakeStore({ state: signal(PublicationState.closed) });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('app-share-link-box')).toBeNull();
    });

    it('shows the selected week in the week picker', async () => {
        //given
        const store = fakeStore({});

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.week-heading__week-select .p-select-label')?.textContent?.trim()).toBe(WEEK_LABEL);
    });

    it('explains that the week is not prepared and links to weekly prep', async () => {
        //given
        const store = fakeStore({
            state: signal(undefined),
            publication: signal(undefined),
            hasPublication: signal(false),
            weekNumber: signal(undefined),
        });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.dashboard__empty')).not.toBeNull();
        expect(page.querySelector('.dashboard__empty a')?.getAttribute('href')).toBe('/week-schedules');
    });

    it('shows the spinner rather than the empty state while loading', async () => {
        //given
        const store = fakeStore({
            state: signal(undefined),
            publication: signal(undefined),
            hasPublication: signal(false),
            isLoading: signal(true),
        });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.dashboard__empty')).toBeNull();
        expect(page.querySelector('p-progressspinner')).not.toBeNull();
    });

    it('shows the spinner in the same card the empty state uses', async () => {
        //given
        const store = fakeStore({
            state: signal(undefined),
            publication: signal(undefined),
            hasPublication: signal(false),
            isLoading: signal(true),
        });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.dashboard__card p-progressspinner')).not.toBeNull();
    });

    it('moves to the picked week through the URL and drops a pending publish request', async () => {
        //given
        const store = fakeStore({});
        const fixture = await renderFixture(store);
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

        //when
        weekPickerModel(fixture).viewToModelUpdate('2026-10-11');

        //then
        expect(navigate).toHaveBeenCalledWith(
            [],
            expect.objectContaining({
                queryParams: { week: '2026-10-11', publish: null },
                queryParamsHandling: 'merge',
            }),
        );
    });

    it('offers an Administrator the lifecycle control for each state', async () => {
        //given
        const store = fakeStore({ state: signal(PublicationState.closed) });

        //when
        const page = await render(store);

        //then
        expect(buttonLabels(page)).toEqual([
            'publications.reopenWindow',
            'publications.downloadExcel',
            'publications.downloadAllTeachersExcel',
        ]);
        expect(page.querySelector('.week-heading__teacher-select')).not.toBeNull();
    });

    it('downloads the all-teachers file of the open week for an Administrator', async () => {
        //given
        const store = fakeStore({ state: signal(PublicationState.open) });
        const page = await render(store);

        //when
        buttonNamed(page, 'publications.downloadAllTeachersExcel').click();

        //then
        expect(store.downloadSchoolExcel).toHaveBeenCalled();
    });

    it('hides the Teacher picker from a Teacher', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.week-heading__teacher-select')).toBeNull();
    });

    it('keeps refresh and the Excel download for a Teacher while the week is open, without extending', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER });

        //when
        const page = await render(store);

        //then
        expect(buttonLabels(page)).toEqual(['general.refresh', 'publications.downloadExcel']);
    });

    it('keeps only the Excel download for a Teacher once the week is closed', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER, state: signal(PublicationState.closed) });

        //when
        const page = await render(store);

        //then
        expect(buttonLabels(page)).toEqual(['publications.downloadExcel']);
    });

    it('tells a Teacher that the Administrator publishes a draft week, with no publish button', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER, state: signal(PublicationState.draft) });

        //when
        const page = await render(store);

        //then
        expect(buttonLabels(page)).toEqual([]);
        expect(page.textContent).toContain('publications.dashboard.draftPromptTeacher');
    });

    it('does not link a Teacher to prepare a week that has no Publication', async () => {
        //given
        const store = fakeStore({
            ...AS_TEACHER,
            state: signal(undefined),
            publication: signal(undefined),
            hasPublication: signal(false),
            weekNumber: signal(undefined),
        });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.dashboard__empty')).not.toBeNull();
        expect(page.querySelector('.dashboard__empty a')).toBeNull();
    });

    it('tells a Teacher these are only their Publications', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.week-heading__only-yours')?.textContent?.trim()).toBe(
            'publications.dashboard.onlyYours',
        );
    });

    it('shows (me) for the signed-in User\'s own Teacher', async () => {
        //given
        const store = fakeStore({
            teachers: signal([{ id: 'teacher-cohen', name: 'Teacher Cohen', isMe: true }]),
        });

        //when
        const page = await render(store);

        //then
        const label = page.querySelector('.week-heading__teacher-select .p-select-label');
        expect(label?.textContent).toContain('Teacher Cohen');
        expect(label?.querySelector('.week-heading__me')?.textContent?.trim()).toBe('publications.me');
        expect(page.querySelector('.week-heading__only-yours')).toBeNull();
    });

    it('offers Extend deadline next to the window status for a phone', async () => {
        //given
        const store = fakeStore({});

        //when
        const page = await render(store);

        //then
        const extend = page.querySelector('.week-heading__window-line .week-heading__extend .p-button-label');
        expect(extend?.textContent?.trim()).toBe('publications.extendWindow');
    });

    it('extends the window from the phone button', async () => {
        //given
        const fixture = await renderFixture(fakeStore({}));
        const page = fixture.componentInstance as unknown as { onExtend: () => void };
        const onExtend = vi.spyOn(page, 'onExtend').mockImplementation(() => undefined);

        //when
        (fixture.nativeElement as HTMLElement)
            .querySelector<HTMLButtonElement>('.week-heading__window-line button.week-heading__extend')
            ?.click();

        //then
        expect(onExtend).toHaveBeenCalledTimes(1);
    });

    it('titles the week without the teacher separator for a phone', async () => {
        //given
        const store = fakeStore({});

        //when
        const page = await render(store);

        //then
        const title = page.querySelector('.week-heading__week');
        expect(title?.querySelector('.week-heading__wide-only')?.textContent?.trim()).toBe(
            'publications.dashboard.weekTitle',
        );
        expect(title?.querySelector('.week-heading__phone-only')?.textContent?.trim()).toBe(
            'publications.dashboard.weekTitleAlone',
        );
    });

    it('leaves the phone Extend out for a Teacher', async () => {
        //given
        const store = fakeStore({ ...AS_TEACHER });

        //when
        const page = await render(store);

        //then
        expect(page.querySelector('.week-heading__extend')).toBeNull();
    });

    it('shows the students who haven\'t submitted only while open', async () => {
        //given
        const open = await render(fakeStore({ state: signal(PublicationState.open) }));
        const otherStates: (Element | null)[] = [];

        //when
        for (const state of [PublicationState.draft, PublicationState.published, PublicationState.closed]) {
            TestBed.resetTestingModule();
            const page = await render(fakeStore({ state: signal(state) }));
            otherStates.push(page.querySelector('app-students-without-submission'));
        }

        //then
        expect(open.querySelector('app-students-without-submission')).not.toBeNull();
        expect(otherStates).toEqual([null, null, null]);
    });

    it('shows who submitted and how much only once the week is closed', async () => {
        //given
        const closed = await render(fakeStore({ state: signal(PublicationState.closed) }));
        const otherStates: (Element | null)[] = [];

        //when
        for (const state of [PublicationState.draft, PublicationState.published, PublicationState.open]) {
            TestBed.resetTestingModule();
            const page = await render(fakeStore({ state: signal(state) }));
            otherStates.push(page.querySelector('app-closed-week-students'));
        }

        //then
        expect(closed.querySelector('app-closed-week-students')).not.toBeNull();
        expect(otherStates).toEqual([null, null, null]);
    });

    it('passes the closed week teacher filter through to the store', async () => {
        //given
        const store = fakeStore({
            state: signal(PublicationState.closed),
            closedWeekStudents: signal({
                notSubmitted: [],
                submitted: [],
                notSubmittedCount: 0,
                submittedCount: 0,
                withoutFlexibilityCount: 0,
            }),
        });
        const fixture = await renderFixture(store);
        const filter = fixture.debugElement
            .queryAll(By.directive(NgModel))
            .find((element) => (element.nativeElement as HTMLElement).matches('.closed-week__teacher-select'));

        //when
        filter!.injector.get(NgModel).viewToModelUpdate('teacher-cohen');

        //then
        expect(store.selectClosedWeekTeacher).toHaveBeenCalledWith('teacher-cohen');
    });

    it('passes the teacher filter through to the store', async () => {
        //given
        const store = fakeStore({});
        const fixture = await renderFixture(store);
        const filter = fixture.debugElement
            .queryAll(By.directive(NgModel))
            .find((element) => (element.nativeElement as HTMLElement).matches('.reminders__teacher-select'));

        //when
        filter!.injector.get(NgModel).viewToModelUpdate('teacher-cohen');

        //then
        expect(store.selectReminderTeacher).toHaveBeenCalledWith('teacher-cohen');
    });

    describe('slot requests', () => {
        const WEDNESDAY_AFTERNOON = {
            slotId: 'slot-a',
            day: DayOfWeek.wednesday,
            window: SlotWindow.afternoon,
            state: SlotState.open,
            requestCount: 2,
            startLocal: '15:00:00',
            endLocal: '18:00:00',
        };

        async function openWeekWithRequests() {
            const closed = new Subject<void>();
            const ref = { onClose: closed, close: vi.fn(() => closed.next()) };
            const dialogs = { open: vi.fn(() => ref) };
            const openedSlot = signal<typeof WEDNESDAY_AFTERNOON | undefined>(undefined);
            const store = fakeStore({
                slotCounts: signal([WEDNESDAY_AFTERNOON]),
                openedSlot,
                openSlotRequests: vi.fn(() => openedSlot.set(WEDNESDAY_AFTERNOON)),
                closeSlotRequests: vi.fn(() => openedSlot.set(undefined)),
            });
            const fixture = await renderFixture(store, dialogs);
            const cell = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
                'button.slot-count--openable',
            );

            return { fixture, store, dialogs, ref, closed, openedSlot, cell: cell! };
        }

        it('closes the list when its slot goes away, as when the week changes', async () => {
            //given
            const { fixture, store, ref, openedSlot, cell } = await openWeekWithRequests();
            cell.click();
            await fixture.whenStable();

            //when
            openedSlot.set(undefined);
            await fixture.whenStable();

            //then
            expect(ref.close).toHaveBeenCalledTimes(1);
            expect(store.closeSlotRequests).toHaveBeenCalledTimes(1);
        });

        it('keeps the list open while its slot is there', async () => {
            //given
            const { fixture, ref, cell } = await openWeekWithRequests();

            //when
            cell.click();
            await fixture.whenStable();

            //then
            expect(ref.close).not.toHaveBeenCalled();
        });

        it('opens the students of a slot from its count', async () => {
            //given
            const { store, dialogs, cell } = await openWeekWithRequests();

            //when
            cell.click();

            //then
            expect(store.openSlotRequests).toHaveBeenCalledWith('slot-a');
            expect(dialogs.open).toHaveBeenCalledWith(
                SlotRequestsDialog,
                expect.objectContaining({
                    showHeader: false,
                    closable: true,
                    modal: true,
                    dismissableMask: true,
                    closeOnEscape: true,
                    styleClass: 'slot-requests-dialog',
                    maskStyleClass: 'slot-requests-mask',
                }),
            );
        });

        it('forgets the slot when the list closes', async () => {
            //given
            const { store, closed, cell } = await openWeekWithRequests();
            cell.click();

            //when
            closed.next();

            //then
            expect(store.closeSlotRequests).toHaveBeenCalledTimes(1);
        });

        it('gives focus back to the cell it opened from', async () => {
            //given
            const { closed, cell } = await openWeekWithRequests();
            cell.click();
            cell.blur();

            //when
            closed.next();

            //then
            expect(document.activeElement).toBe(cell);
        });
    });
});
