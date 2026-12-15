import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject, input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { NotificationService } from '../../core/notification.service';
import { DynamicFormComponent } from '../../shared/dynamic-form.component';
import { PublicForm } from '../../models/form.models';

@Component({
  standalone: true,
  imports: [DynamicFormComponent],
  template: `
    <main class="public-page">
      @if (loading) { <div class="public-card"><p class="muted">Loading form…</p></div> }
      @else if (form) {
        <section class="public-card">
          <div class="public-brand"><span class="brand-mark small-mark">F</span> Form Studio</div>
          <h1>{{ form.title }}</h1>
          @if (form.description) { <p class="muted">{{ form.description }}</p> }
          @if (submitted) {
            <div class="success-panel" role="status"><div class="success-icon">✓</div>
              <h2>Response received</h2><p>Thank you for taking the time to respond.</p></div>
          } @else {
            <fb-dynamic-form [schema]="form.schema" [submitting]="submitting"
              (formSubmitted)="submit($event)" />
          }
        </section>
      } @else {
        <section class="public-card"><h1>This form isn't available</h1>
          <p class="muted">The link may have expired or the form may no longer be published.</p></section>
      }
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PublicFormComponent implements OnInit {
  readonly token = input.required<string>();
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly notifications = inject(NotificationService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  form: PublicForm | null = null;
  loading = true;
  submitting = false;
  submitted = false;

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.api.getPublicForm(token).subscribe({
      next: form => {
        this.form = form;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  submit(answers: Record<string, unknown>): void {
    if (this.submitting) return;
    this.submitting = true;
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.api.submit(token, answers).subscribe({
      next: () => {
        this.submitting = false;
        this.submitted = true;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.submitting = false;
        this.changeDetector.markForCheck();
        this.notifications.show('Your response was not submitted. Your answers are still on this page.');
      }
    });
  }
}
