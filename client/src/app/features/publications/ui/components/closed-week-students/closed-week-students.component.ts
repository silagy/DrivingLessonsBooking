import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { SelectModule } from 'primeng/select';
import { InitialsPipe } from '../../../../../shared/pipes/initials.pipe';
import { ClosedWeekStudents } from '../../../domain/closed-week-students';
import { TeacherOption } from '../../../domain/teacher-option.model';

const ALL_TEACHERS = 'all-teachers';

const SINGLE_COUNT = 1;

const SUMMARY_KEYS = {
    many: 'publications.closedWeek.summary',
    notSubmittedOne: 'publications.closedWeek.summaryNotSubmittedOne',
    submittedOne: 'publications.closedWeek.summarySubmittedOne',
    bothOne: 'publications.closedWeek.summaryBothOne',
};

const SUMMARY_WITHOUT_FLEXIBILITY_KEYS: typeof SUMMARY_KEYS = {
    many: 'publications.closedWeek.summaryWithoutFlexibility',
    notSubmittedOne: 'publications.closedWeek.summaryWithoutFlexibilityNotSubmittedOne',
    submittedOne: 'publications.closedWeek.summaryWithoutFlexibilitySubmittedOne',
    bothOne: 'publications.closedWeek.summaryWithoutFlexibilityBothOne',
};

interface TeacherFilterOption {
    id: string;
    name: string;
}

@Component({
    selector: 'app-closed-week-students',
    imports: [FormsModule, TranslocoPipe, ProgressSpinnerModule, SelectModule, InitialsPipe],
    templateUrl: './closed-week-students.component.html',
    styleUrl: './closed-week-students.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClosedWeekStudentsComponent {
    readonly students = input.required<ClosedWeekStudents | null>();
    readonly isLoading = input.required<boolean>();
    readonly errorKey = input.required<string | null>();
    readonly showTeacherFilter = input.required<boolean>();
    readonly teachers = input.required<TeacherOption[]>();
    readonly selectedTeacherId = input.required<string | null>();
    readonly dataAsOf = input.required<string>();

    readonly teacherFiltered = output<string | null>();

    protected readonly allTeachers = ALL_TEACHERS;

    protected readonly single = SINGLE_COUNT;

    protected readonly expanded = signal(false);

    protected readonly notSubmittedCount = computed(() => this.students()?.notSubmittedCount ?? 0);

    protected readonly submittedCount = computed(() => this.students()?.submittedCount ?? 0);

    protected readonly total = computed(() => this.notSubmittedCount() + this.submittedCount());

    protected readonly summaryKey = computed(() => {
        const keys = this.students()?.withoutFlexibilityCount ? SUMMARY_WITHOUT_FLEXIBILITY_KEYS : SUMMARY_KEYS;
        const notSubmittedIsOne = this.notSubmittedCount() === SINGLE_COUNT;
        const submittedIsOne = this.submittedCount() === SINGLE_COUNT;

        if (notSubmittedIsOne && submittedIsOne) {
            return keys.bothOne;
        }

        if (notSubmittedIsOne) {
            return keys.notSubmittedOne;
        }

        return submittedIsOne ? keys.submittedOne : keys.many;
    });

    protected readonly showTeacherHeadings = computed(
        () => this.showTeacherFilter() && this.selectedTeacherId() === null,
    );

    protected readonly filterOptions = computed<TeacherFilterOption[]>(() => [
        { id: ALL_TEACHERS, name: '' },
        ...this.teachers().map((teacher) => ({ id: teacher.id, name: teacher.name })),
    ]);

    protected readonly filterValue = computed(() => this.selectedTeacherId() ?? ALL_TEACHERS);

    protected toggleSubmitted(): void {
        this.expanded.update((expanded) => !expanded);
    }

    protected onTeacherFiltered(value: string): void {
        this.teacherFiltered.emit(value === ALL_TEACHERS ? null : value);
    }
}
