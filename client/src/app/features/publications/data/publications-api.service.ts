import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ExtendPublicationWindowRequest } from './extend-publication-window.request';
import { GetPublicationDashboardResponse } from './get-publication-dashboard.response';
import { GetPublicationResponse } from './get-publication.response';
import { ItemForFindPublicationHistoryResponse } from './item-for-find-publication-history.response';
import { ItemForFindSlotRequestsResponse } from './item-for-find-slot-requests.response';
import { ItemForFindStudentSubmissionsResponse } from './item-for-find-student-submissions.response';
import { ItemForFindStudentsWithoutSubmissionResponse } from './item-for-find-students-without-submission.response';
import { PublishPublicationRequest } from './publish-publication.request';
import { ReopenPublicationRequest } from './reopen-publication.request';

@Injectable({ providedIn: 'root' })
export class PublicationsApiService {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = 'api/publications';

    getByWeek(week: string): Observable<GetPublicationResponse> {
        const params = new HttpParams().set('week', week);

        return this.http.get<GetPublicationResponse>(`${this.baseUrl}/by-week`, { params });
    }

    publish(id: string, request: PublishPublicationRequest): Observable<void> {
        return this.http.post<void>(`${this.baseUrl}/${id}/publish`, request);
    }

    extendWindow(id: string, request: ExtendPublicationWindowRequest): Observable<void> {
        return this.http.post<void>(`${this.baseUrl}/${id}/extend-window`, request);
    }

    reopen(id: string, request: ReopenPublicationRequest): Observable<void> {
        return this.http.post<void>(`${this.baseUrl}/${id}/reopen`, request);
    }

    getDashboard(id: string, teacherId: string): Observable<GetPublicationDashboardResponse> {
        const params = new HttpParams().set('teacherId', teacherId);

        return this.http.get<GetPublicationDashboardResponse>(`${this.baseUrl}/${id}/dashboard`, { params });
    }

    findSlotRequests(id: string, teacherId: string, slotId: string): Observable<ItemForFindSlotRequestsResponse[]> {
        const params = new HttpParams().set('teacherId', teacherId);

        return this.http.get<ItemForFindSlotRequestsResponse[]>(`${this.baseUrl}/${id}/slots/${slotId}/requests`, {
            params,
        });
    }

    findStudentsWithoutSubmission(
        id: string,
        teacherId: string,
    ): Observable<ItemForFindStudentsWithoutSubmissionResponse[]> {
        const params = new HttpParams().set('teacherId', teacherId);

        return this.http.get<ItemForFindStudentsWithoutSubmissionResponse[]>(
            `${this.baseUrl}/${id}/students-without-submission`,
            { params },
        );
    }

    findSchoolStudentsWithoutSubmission(id: string): Observable<ItemForFindStudentsWithoutSubmissionResponse[]> {
        return this.http.get<ItemForFindStudentsWithoutSubmissionResponse[]>(
            `${this.baseUrl}/${id}/school-students-without-submission`,
        );
    }

    findStudentSubmissions(id: string, teacherId: string): Observable<ItemForFindStudentSubmissionsResponse[]> {
        const params = new HttpParams().set('teacherId', teacherId);

        return this.http.get<ItemForFindStudentSubmissionsResponse[]>(`${this.baseUrl}/${id}/student-submissions`, {
            params,
        });
    }

    findSchoolStudentSubmissions(id: string): Observable<ItemForFindStudentSubmissionsResponse[]> {
        return this.http.get<ItemForFindStudentSubmissionsResponse[]>(
            `${this.baseUrl}/${id}/school-student-submissions`,
        );
    }

    findHistory():Observable<ItemForFindPublicationHistoryResponse[]> {
        return this.http.get<ItemForFindPublicationHistoryResponse[]>(`${this.baseUrl}/history`);
    }

    downloadExcel(id: string, teacherId: string): Observable<Blob> {
        const params = new HttpParams().set('teacherId', teacherId);

        return this.http.get(`${this.baseUrl}/${id}/excel`, { params, responseType: 'blob' });
    }

    downloadSchoolExcel(id: string): Observable<Blob> {
        return this.http.get(`${this.baseUrl}/${id}/school-excel`, { responseType: 'blob' });
    }
}
