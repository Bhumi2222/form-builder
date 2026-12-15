import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import {
  ApiEnvelope, FormDefinition, FormSchema, FormSubmission, Page, PublicForm
} from '../models/form.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly http: HttpClient) {}

  listForms(): Observable<Page<FormDefinition>> {
    const params = new HttpParams().set('page', '0').set('size', '50').set('sort', 'updatedAt,desc');
    return this.http.get<ApiEnvelope<Page<FormDefinition>>>('/api/forms', { params }).pipe(map(result => result.data));
  }

  getForm(id: string): Observable<FormDefinition> {
    return this.http.get<ApiEnvelope<FormDefinition>>(`/api/forms/${id}`).pipe(map(result => result.data));
  }

  listSubmissions(formId: string): Observable<Page<FormSubmission>> {
    const params = new HttpParams().set('page', '0').set('size', '50').set('sort', 'submittedAt,desc');
    return this.http.get<ApiEnvelope<Page<FormSubmission>>>(`/api/forms/${formId}/submissions`, { params })
      .pipe(map(result => result.data));
  }

  saveForm(id: string | null, title: string, description: string, schema: FormSchema): Observable<FormDefinition> {
    const payload = { title, description, schema };
    const request = id
      ? this.http.put<ApiEnvelope<FormDefinition>>(`/api/forms/${id}`, payload)
      : this.http.post<ApiEnvelope<FormDefinition>>('/api/forms', payload);
    return request.pipe(map(result => result.data));
  }

  publish(id: string): Observable<FormDefinition> {
    return this.http.post<ApiEnvelope<FormDefinition>>(`/api/forms/${id}/publish`, {}).pipe(map(result => result.data));
  }

  getPublicForm(token: string): Observable<PublicForm> {
    return this.http.get<ApiEnvelope<PublicForm>>(`/api/public/forms/${encodeURIComponent(token)}`)
      .pipe(map(result => result.data));
  }

  submit(token: string, answers: Record<string, unknown>): Observable<unknown> {
    return this.http.post<ApiEnvelope<unknown>>(
      `/api/public/forms/${encodeURIComponent(token)}/submit`, answers
    ).pipe(map(result => result.data));
  }
}
