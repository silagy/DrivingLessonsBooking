import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, linkedSignal, resource, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, Observable } from 'rxjs';
import { AppRoutes } from '../../../shared/config/app-routes';
import { PublicationState } from '../../../shared/models/publication-state.enum';
import { SlotWindow } from '../../../shared/models/slot-window.enum';
import { windowTimesOf } from '../../../shared/dates/window-times';
import { AuthService } from '../../../core/auth.service';
import { LanguageService } from '../../../core/language.service';
import { formatInstantInJerusalem } from '../../../shared/dates/jerusalem-time';
import { ClipboardService } from '../../../core/services/clipboard.service';
import { FileDownloadService } from '../../../core/services/file-download.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExtendPublicationWindowRequest } from '../data/extend-publication-window.request';
import { GetPublicationDashboardResponse } from '../data/get-publication-dashboard.response';
import { GetPublicationResponse } from '../data/get-publication.response';
import { ItemForFindPublicationHistoryResponse } from '../data/item-for-find-publication-history.response';
import { ItemForFindSlotRequestsResponse } from '../data/item-for-find-slot-requests.response';
import { ItemForFindStudentsWithoutSubmissionResponse } from '../data/item-for-find-students-without-submission.response';
import { PublicationsApiService } from '../data/publications-api.service';
import { PublishPublicationRequest } from '../data/publish-publication.request';
import { ReopenPublicationRequest } from '../data/reopen-publication.request';
import { TeacherOptionsApiService } from '../data/teacher-options-api.service';
import { SlotCountForGetPublicationDashboardResponse } from '../data/get-publication-dashboard.response';
import { ClosedWeekStudents, closedWeekStudentsOf } from '../domain/closed-week-students';
import { ReminderRow } from '../domain/reminder-row.model';
import { TeacherOption } from '../domain/teacher-option.model';
import { ReminderMessageInput, reminderMessageParams, whatsAppChatUrl } from '../domain/whatsapp-reminder';
import { buildWeekOptions, WeekOption, weekRangeLabel, withWeekOption } from '../domain/week-options';
import { parseIsoDate } from '../../../shared/dates/parse-iso-date';

const HTTP_NOT_FOUND = 404;
const REMINDER_LANGUAGE = 'he';
const REMINDER_MESSAGE_KEY = 'publications.reminders.message';

type ReminderWeek = Omit<ReminderMessageInput, 'studentName' | 'teacherName'>;

@Injectable({ providedIn: 'root' })
export class PublicationsStore {
    private readonly auth = inject(AuthService);
    private readonly api = inject(PublicationsApiService);
    private readonly teachersApi = inject(TeacherOptionsApiService);
    private readonly toast = inject(ToastService);
    private readonly language = inject(LanguageService);
    private readonly transloco = inject(TranslocoService);
    private readonly clipboard = inject(ClipboardService);
    private readonly fileDownload = inject(FileDownloadService);
    private readonly document = inject(DOCUMENT);

    private readonly selectedWeekStartState = signal<string>(defaultWeekStart());
    private readonly mutating = signal(false);
    private readonly loadedAtState = signal<string | null>(null);

    private readonly teachersResource = resource({
        params: () => (this.auth.isAdministrator() ? true : undefined),
        loader: () => firstValueFrom(this.teachersApi.findTeachers()),
    });

    private readonly publicationResource = resource({
        params: () => ({ weekStart: this.selectedWeekStartState() }),
        loader: ({ params }) => this.loadByWeek(params.weekStart),
    });

    private readonly dashboardResource = resource({
        params: () => {
            const publication = this.publication();
            const teacherId = this.selectedTeacherIdState();

            return publication && teacherId ? { publicationId: publication.id, teacherId } : undefined;
        },
        loader: async ({ params }) => {
            const dashboard = await firstValueFrom(
                this.api.getDashboard(params.publicationId, params.teacherId),
            );
            this.loadedAtState.set(new Date().toISOString());

            return dashboard;
        },
    });

    private readonly remindersResource = resource({
        params: () => {
            const publication = this.publication();

            if (publication?.state !== PublicationState.open) {
                return undefined;
            }

            if (this.auth.isAdministrator()) {
                return { publicationId: publication.id, teacherId: null };
            }

            const teacherId = this.auth.teacherId();

            return teacherId ? { publicationId: publication.id, teacherId } : undefined;
        },
        loader: ({ params }) =>
            firstValueFrom(
                params.teacherId
                    ? this.api.findStudentsWithoutSubmission(params.publicationId, params.teacherId)
                    : this.api.findSchoolStudentsWithoutSubmission(params.publicationId),
            ),
    });

    private readonly closedWeekResource = resource({
        params: () => {
            const publication = this.publication();

            if (publication?.state !== PublicationState.closed) {
                return undefined;
            }

            if (this.auth.isAdministrator()) {
                return { publicationId: publication.id, teacherId: null };
            }

            const teacherId = this.auth.teacherId();

            return teacherId ? { publicationId: publication.id, teacherId } : undefined;
        },
        loader: ({ params }) =>
            firstValueFrom(
                params.teacherId
                    ? this.api.findStudentSubmissions(params.publicationId, params.teacherId)
                    : this.api.findSchoolStudentSubmissions(params.publicationId),
            ),
    });

    private readonly closedWeekTeacherIdState = linkedSignal<string | undefined, string | null>({
        source: () => this.publication()?.id,
        computation: () => null,
    });

    private readonly hebrewResource = resource({
        params: () => (this.state() === PublicationState.open ? true : undefined),
        loader: () => firstValueFrom(this.transloco.load(REMINDER_LANGUAGE)),
    });

    private readonly reminderTeacherIdState = linkedSignal<string | undefined, string | null>({
        source: () => this.publication()?.id,
        computation: () => null,
    });

    private readonly historyResource = resource({
        params: () => this.auth.token() ?? undefined,
        loader: () => firstValueFrom(this.api.findHistory()),
    });

    readonly selectedWeekStart = this.selectedWeekStartState.asReadonly();
    readonly isMutating = this.mutating.asReadonly();

    readonly history = computed<ItemForFindPublicationHistoryResponse[]>(() =>
        this.historyResource.hasValue() ? this.historyResource.value() : [],
    );
    readonly historyIsLoading = this.historyResource.isLoading;
    readonly historyError = computed(() => (this.historyResource.error() ? 'publications.history.loadFailed' : null));
    readonly historyIsEmpty = computed(() => !this.historyIsLoading() && this.history().length === 0);

    readonly teachers = computed<TeacherOption[]>(() => {
        const items = this.teachersResource.hasValue() ? this.teachersResource.value() : [];
        const ownTeacherId = this.auth.teacherId();

        return items
            .map((item) => ({ id: item.id, name: item.name, isMe: item.id === ownTeacherId }))
            .sort((a, b) => a.name.localeCompare(b.name));
    });

    private readonly teacherSelectionSource = computed(() => ({
        teachers: this.teachers(),
        userId: this.auth.userId(),
    }));

    private readonly selectedTeacherIdState = linkedSignal<
        { teachers: TeacherOption[]; userId: string | null },
        string | null
    >({
        source: this.teacherSelectionSource,
        computation: (source, previous) => {
            if (this.auth.isTeacher()) {
                return this.auth.teacherId();
            }

            const choiceOfSameUser = previous?.source.userId === source.userId ? previous.value : null;
            const ownTeacher = source.teachers.find((teacher) => teacher.isMe);

            return choiceOfSameUser ?? ownTeacher?.id ?? source.teachers[0]?.id ?? null;
        },
    });

    private readonly openedSlotIdState = linkedSignal<string, string | null>({
        source: () => `${this.publication()?.id ?? ''}|${this.selectedTeacherIdState() ?? ''}`,
        computation: () => null,
    });

    private readonly slotRequestsResource = resource({
        params: () => {
            const publication = this.publication();
            const teacherId = this.selectedTeacherIdState();
            const slotId = this.openedSlotIdState();

            return publication && teacherId && slotId ? { publicationId: publication.id, teacherId, slotId } : undefined;
        },
        loader: ({ params }) =>
            firstValueFrom(this.api.findSlotRequests(params.publicationId, params.teacherId, params.slotId)),
    });

    readonly selectedTeacherId = this.selectedTeacherIdState.asReadonly();
    readonly canChooseTeacher = computed(() => this.auth.isAdministrator());
    readonly canManageLifecycle = computed(() => this.auth.isAdministrator());

    readonly weekOptions = computed<WeekOption[]>(() => buildWeekOptions(this.language.locale()));

    readonly weekChoices = computed<WeekOption[]>(() =>
        withWeekOption(this.weekOptions(), this.selectedWeekStartState(), this.language.locale()),
    );

    readonly weekLabel = computed<string>(() => {
        const weekStart = parseIsoDate(this.selectedWeekStartState());

        return weekRangeLabel(weekStart, this.language.locale());
    });

    readonly publication = computed<GetPublicationResponse | undefined>(() =>
        this.publicationResource.hasValue() ? this.publicationResource.value() : undefined,
    );

    readonly weekNumber = computed<number | undefined>(() => this.publication()?.weekNumber);

    readonly state = computed<PublicationState | undefined>(() => this.publication()?.state);

    readonly shareLink = computed<string>(() => {
        const token = this.publication()?.linkToken;

        return token ? this.buildShareLink(token) : '';
    });

    readonly dataAsOf = computed<string>(() => {
        const loadedAt = this.loadedAtState();

        return loadedAt ? formatInstantInJerusalem(loadedAt, this.language.locale()) : '';
    });

    readonly dashboard = computed<GetPublicationDashboardResponse | undefined>(() =>
        this.dashboardResource.hasValue() ? this.dashboardResource.value() : undefined,
    );

    readonly slotCounts = computed<SlotCountForGetPublicationDashboardResponse[]>(
        () => this.dashboard()?.slotCounts ?? [],
    );

    readonly windowTimes = computed<Partial<Record<SlotWindow, string>>>(() => windowTimesOf(this.slotCounts()));

    readonly openedSlot = computed<SlotCountForGetPublicationDashboardResponse | undefined>(() => {
        const slotId = this.openedSlotIdState();

        return slotId ? this.slotCounts().find((slot) => slot.slotId === slotId) : undefined;
    });

    readonly slotRequests = computed<ItemForFindSlotRequestsResponse[]>(() =>
        this.slotRequestsResource.hasValue() ? this.slotRequestsResource.value() : [],
    );
    readonly slotRequestsAreLoading = this.slotRequestsResource.isLoading;
    readonly slotRequestsError = computed(() =>
        this.slotRequestsResource.error() ? 'publications.slotRequests.loadFailed' : null,
    );

    readonly reminderTeacherId = this.reminderTeacherIdState.asReadonly();

    readonly reminderRows = computed<ReminderRow[]>(() => {
        const publication = this.publication();
        const windowEndUtc = publication?.windowEndUtc;

        if (!publication || !windowEndUtc || !this.remindersResource.hasValue() || !this.hebrewResource.hasValue()) {
            return [];
        }

        const teacherId = this.reminderTeacherIdState();
        const week: ReminderWeek = {
            weekNumber: publication.weekNumber,
            weekStart: publication.weekStart,
            windowEndUtc,
            link: this.shareLink(),
        };

        return this.remindersResource
            .value()
            .filter((student) => !teacherId || student.teacherId === teacherId)
            .map((student) => this.reminderRowOf(student, week));
    });

    readonly remindersAreLoading = computed(
        () => this.remindersResource.isLoading() || this.hebrewResource.isLoading(),
    );

    readonly remindersError = computed(() =>
        this.remindersResource.error() || this.hebrewResource.error() ? 'publications.reminders.loadFailed' : null,
    );

    readonly closedWeekTeacherId = this.closedWeekTeacherIdState.asReadonly();

    readonly closedWeekStudents = computed<ClosedWeekStudents | null>(() => {
        if (!this.closedWeekResource.hasValue()) {
            return null;
        }

        const teacherId = this.closedWeekTeacherIdState();

        return closedWeekStudentsOf(
            this.closedWeekResource.value().filter((student) => !teacherId || student.teacherId === teacherId),
        );
    });

    readonly closedWeekIsLoading = this.closedWeekResource.isLoading;

    readonly closedWeekError = computed(() =>
        this.closedWeekResource.error() ? 'publications.closedWeek.loadFailed' : null,
    );

    readonly hasPublication = computed(() => this.publication() !== undefined);

    readonly isLoading = computed(
        () =>
            this.publicationResource.isLoading() ||
            this.teachersResource.isLoading() ||
            this.dashboardResource.isLoading(),
    );

    readonly loadError = computed(() => {
        const failed =
            this.publicationResource.error() ||
            this.dashboardResource.error() ||
            this.teachersResource.error();

        return failed ? 'publications.loadFailed' : undefined;
    });

    selectTeacher(teacherId: string): void {
        if (!this.canChooseTeacher()) {
            return;
        }

        this.selectedTeacherIdState.set(teacherId);
    }

    selectWeek(weekStart: string): void {
        this.selectedWeekStartState.set(weekStart);
    }

    openSlotRequests(slotId: string): void {
        this.openedSlotIdState.set(slotId);
    }

    closeSlotRequests(): void {
        this.openedSlotIdState.set(null);
    }

    selectReminderTeacher(teacherId: string | null): void {
        if (!this.auth.isAdministrator()) {
            return;
        }

        this.reminderTeacherIdState.set(teacherId);
    }

    selectClosedWeekTeacher(teacherId: string | null): void {
        if (!this.auth.isAdministrator()) {
            return;
        }

        this.closedWeekTeacherIdState.set(teacherId);
    }

    async publish(request: PublishPublicationRequest): Promise<void> {
        const id = this.publication()?.id;

        if (!id) {
            return;
        }

        await this.executeCommand(() => this.api.publish(id, request), 'publications.published');
    }

    async extendWindow(request: ExtendPublicationWindowRequest): Promise<void> {
        const id = this.publication()?.id;

        if (!id) {
            return;
        }

        await this.executeCommand(() => this.api.extendWindow(id, request), 'publications.extended');
    }

    async reopen(request: ReopenPublicationRequest): Promise<void> {
        const id = this.publication()?.id;

        if (!id) {
            return;
        }

        await this.executeCommand(() => this.api.reopen(id, request), 'publications.reopened');
    }

    async copyLink(): Promise<void> {
        const link = this.shareLink();

        if (!link) {
            return;
        }

        const copied = await this.clipboard.copy(link);

        if (copied) {
            this.toast.success('publications.linkCopied');

            return;
        }

        this.toast.apiError(undefined);
    }

    async downloadExcel(publicationId?: string, teacherId?: string, weekStart?: string): Promise<void> {
        const id = publicationId ?? this.publication()?.id;
        const teacher = teacherId ?? this.selectedTeacherIdState();
        const week = weekStart ?? this.selectedWeekStartState();

        if (!id || !teacher) {
            return;
        }

        this.mutating.set(true);

        try {
            const blob = await firstValueFrom(this.api.downloadExcel(id, teacher));
            this.fileDownload.download(blob, `week-${week}.xlsx`);
        } catch (error) {
            this.toast.apiError(error);
        } finally {
            this.mutating.set(false);
        }
    }

    async downloadSchoolExcel(publicationId?: string, weekStart?: string): Promise<void> {
        const id = publicationId ?? this.publication()?.id;
        const week = weekStart ?? this.selectedWeekStartState();

        if (!id) {
            return;
        }

        this.mutating.set(true);

        try {
            const blob = await firstValueFrom(this.api.downloadSchoolExcel(id));
            this.fileDownload.download(blob, `week-${week}-school.xlsx`);
        } catch (error) {
            this.toast.apiError(error);
        } finally {
            this.mutating.set(false);
        }
    }

    refresh(): void {
        this.publicationResource.reload();
    }

    reloadHistory(): void {
        this.historyResource.reload();
    }

    private reminderRowOf(student: ItemForFindStudentsWithoutSubmissionResponse, week: ReminderWeek): ReminderRow {
        return {
            studentId: student.studentId,
            studentName: student.studentName,
            teacherName: student.teacherName,
            phone: student.phone,
            whatsAppUrl: student.whatsAppNumber
                ? whatsAppChatUrl(student.whatsAppNumber, this.reminderMessage(student, week))
                : null,
        };
    }

    private reminderMessage(student: ItemForFindStudentsWithoutSubmissionResponse, week: ReminderWeek): string {
        const params = reminderMessageParams({
            ...week,
            studentName: student.studentName,
            teacherName: student.teacherName,
        });

        return this.transloco.translate(REMINDER_MESSAGE_KEY, params, REMINDER_LANGUAGE);
    }

    private buildShareLink(token: string): string {
        return `${this.document.location.origin}/${AppRoutes.studentForm}/${token}`;
    }

    private async loadByWeek(weekStart: string): Promise<GetPublicationResponse | undefined> {
        try {
            return await firstValueFrom(this.api.getByWeek(weekStart));
        } catch (error) {
            if (isStatus(error, HTTP_NOT_FOUND)) {
                return undefined;
            }

            throw error;
        }
    }

    private async executeCommand(command: () => Observable<void>, successKey: string): Promise<void> {
        this.mutating.set(true);

        try {
            await firstValueFrom(command());
            this.toast.success(successKey);
            this.refresh();
        } catch (error) {
            this.toast.apiError(error);
        } finally {
            this.mutating.set(false);
        }
    }
}

function defaultWeekStart(): string {
    const options = buildWeekOptions('en');

    return options[0].weekStart;
}

function isStatus(error: unknown, status: number): boolean {
    return error instanceof HttpErrorResponse && error.status === status;
}
