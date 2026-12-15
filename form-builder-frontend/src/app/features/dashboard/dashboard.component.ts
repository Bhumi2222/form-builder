import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { catchError, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';
import { FormDefinition, FormSubmission } from '../../models/form.models';

interface SubmissionAnswerView { label: string; value: string; }
interface SubmissionView {
  id: string;
  formTitle: string;
  submittedAt: string;
  answers: SubmissionAnswerView[];
}

@Component({
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatChipsModule, DatePipe],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" routerLink="/"> <span class="brand-mark small-mark">F</span> Form Studio</a>
        <div class="user-menu"><span>{{ auth.user()?.email }}</span>
          <button mat-button (click)="signOut()">Sign out</button></div>
      </header>
      <div class="dashboard-layout">
        <nav class="dashboard-sidebar" aria-label="Workspace navigation">
          <a class="dashboard-nav-link" href="#forms"><span>Forms</span><span>{{ forms.length }}</span></a>
          <a class="dashboard-nav-link" href="#submissions"><span>Submissions</span><span>{{ responseCount }}</span></a>
        </nav>
        <main class="dashboard page-wrap">
        <section class="page-heading">
          <div><p class="eyebrow">WORKSPACE</p><h1>Your forms</h1>
            <p class="muted">Design, publish and collect responses in one place.</p></div>
          <button mat-flat-button color="primary" (click)="create()">＋ Create form</button>
        </section>
        <section class="metric-row">
          <article class="metric"><span>Total forms</span><strong>{{ forms.length }}</strong></article>
          <article class="metric"><span>Published</span><strong>{{ publishedCount }}</strong></article>
          <article class="metric"><span>Drafts</span><strong>{{ draftCount }}</strong></article>
          <article class="metric"><span>Responses</span><strong>{{ responseCount }}</strong><small>Submitted responses</small></article>
        </section>
        <section class="panel" id="forms">
          <div class="panel-heading"><div><h2>Recent forms</h2><p class="muted">Your latest work, all in one place.</p></div>
            <button mat-button (click)="load()">Refresh</button></div>
          @if (loading) { <p class="empty-state">Loading your workspace…</p> }
          @else if (forms.length === 0) {
            <div class="empty-state"><div class="empty-icon">✦</div><h3>Start with a blank canvas</h3>
              <p>Build your first form with a few clicks.</p>
              <button mat-stroked-button color="primary" (click)="create()">Create your first form</button></div>
          } @else {
            <div class="form-list">
              @for (form of forms; track form.id) {
                <div class="form-row">
  <a class="form-row-main" [routerLink]="['/editor', form.id]">
    <span class="form-icon">F</span>
    <span class="form-name"><strong>{{ form.title }}</strong><small>Modified {{ form.updatedAt | date:'mediumDate' }}</small></span>
    <span class="status" [class.published]="form.status === 'PUBLISHED'">{{ form.status }}</span>
  </a>
  @if (form.status === 'PUBLISHED' && form.publicToken) {
    <button mat-button type="button" (click)="copyPublicLink(form.publicToken, $event)">Share link</button>
  }
</div>
              }
            </div>
          }
        </section>
        <section class="panel response-panel" id="submissions">
          <div class="panel-heading"><div><h2>Recent responses</h2><p class="muted">Answers submitted to your published forms.</p></div>
            <button mat-button (click)="load()">Refresh responses</button></div>
          @if (responsesLoading) {
            <p class="empty-state">Loading responses…</p>
          } @else if (submissions.length === 0) {
            <p class="empty-state">No responses yet. Responses will appear here after someone submits a published form.</p>
          } @else {
            <div class="response-list">
              @for (submission of submissions; track submission.id) {
                <article class="response-row">
                  <div class="response-heading"><strong>{{ submission.formTitle }}</strong>
                    <small>{{ submission.submittedAt | date:'medium' }}</small></div>
                  @for (answer of submission.answers; track answer.label) {
                    <p class="response-answer"><strong>{{ answer.label }}:</strong> {{ answer.value }}</p>
                  }
                </article>
              }
            </div>
          }
        </section>
        </main>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly notifications = inject(NotificationService);
  forms: FormDefinition[] = [];
  submissions: SubmissionView[] = [];
  responseCount = 0;
  loading = true;
  responsesLoading = true;

  get publishedCount(): number { return this.forms.filter(form => form.status === 'PUBLISHED').length; }
  get draftCount(): number { return this.forms.filter(form => form.status === 'DRAFT').length; }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.api.listForms().subscribe({
      next: page => {
        this.forms = page.content;
        this.loading = false;
        this.changeDetector.markForCheck();
        this.loadSubmissions(page.content);
      },
      error: () => {
        this.loading = false;
        this.responsesLoading = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  private loadSubmissions(forms: FormDefinition[]): void {
    this.submissions = [];
    this.responseCount = 0;
    this.responsesLoading = true;
    if (forms.length === 0) {
      this.responsesLoading = false;
      this.changeDetector.markForCheck();
      return;
    }

    forkJoin(forms.map(form => this.api.listSubmissions(form.id).pipe(
      map(page => ({ form, submissions: page.content, totalElements: page.totalElements })),
      catchError(() => of({ form, submissions: [] as FormSubmission[], totalElements: 0 }))
    ))).subscribe(results => {
      this.responseCount = results.reduce((total, result) => total + result.totalElements, 0);
      this.submissions = results.flatMap(({ form, submissions }) => submissions.map(submission => ({
        id: submission.id,
        formTitle: form.title,
        submittedAt: submission.submittedAt,
        answers: Object.entries(submission.answers ?? {}).map(([key, value]) => ({
          label: form.schema.fields.find(field => field.key === key)?.label ?? key,
          value: this.formatAnswer(value)
        }))
      }))).sort((left, right) => right.submittedAt.localeCompare(left.submittedAt)).slice(0, 10);
      this.responsesLoading = false;
      this.changeDetector.markForCheck();
    });
  }

  private formatAnswer(value: unknown): string {
    if (Array.isArray(value)) return value.map(item => String(item)).join(', ');
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  copyPublicLink(token: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const link = `${window.location.origin}/public/${encodeURIComponent(token)}`;
    navigator.clipboard.writeText(link).then(
      () => this.notifications.show('Public form link copied to clipboard.'),
      () => window.prompt('Copy this public form link to share it:', link)
    );
  }

  create(): void { void this.router.navigate(['/editor', 'new']); }
  signOut(): void { this.auth.logout(); void this.router.navigate(['/login']); }
}
