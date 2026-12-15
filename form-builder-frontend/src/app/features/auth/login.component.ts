import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <main class="auth-page">
  <section class="auth-shell">
    <aside class="auth-showcase">
      <a class="auth-showcase-brand" href="/login"><span class="brand-mark">F</span><span>FORM STUDIO</span></a>
      <div class="auth-showcase-copy">
        <p class="auth-showcase-kicker">ASK BETTER QUESTIONS</p>
        <h2>Make every response count.</h2>
        <p>Create thoughtful forms, share them in seconds, and turn feedback into your next great idea.</p>
      </div>
      <div class="auth-showcase-art" aria-hidden="true">
        <div class="showcase-orb orb-one"></div><div class="showcase-orb orb-two"></div>
        <div class="showcase-form-card">
          <div class="showcase-card-top"><span></span><span></span><span></span></div>
          <i class="showcase-line line-wide"></i><i class="showcase-line line-short"></i>
          <div class="showcase-choice"><b></b><i></i></div>
          <div class="showcase-choice"><b></b><i></i></div>
          <div class="showcase-choice"><b></b><i></i></div>
          <div class="showcase-submit"></div>
        </div>
        <div class="showcase-note"><span>✓</span><div><b></b><i></i></div></div>
        <div class="showcase-spark spark-one">✦</div><div class="showcase-spark spark-two">✧</div>
      </div>
      <p class="auth-showcase-footer">One place for forms and feedback.</p>
    </aside>
    <section class="auth-card">
      <div class="auth-card-heading">
        <p class="eyebrow">YOUR WORKSPACE</p>
        <h1>{{ registerMode ? 'Create your workspace' : 'Welcome back' }}</h1>
        <p class="muted">{{ registerMode ? 'Start collecting useful feedback today.' : 'Sign in to manage your forms and responses.' }}</p>
      </div>
      @if (!registerMode) {
        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline"><mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email">
          </mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Password</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password">
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="form.invalid || busy">
            {{ busy ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>
      }
      <p class="auth-switch muted small">{{ registerMode ? 'Already have a workspace?' : 'New to Form Studio?' }}
        <a href="#" (click)="showRegister($event)">{{ registerMode ? 'Sign in' : 'Create an account' }}</a></p>
      @if (registerMode) {
        <form [formGroup]="registerForm" (ngSubmit)="register()">
          <mat-form-field appearance="outline"><mat-label>Organization</mat-label>
            <input matInput formControlName="organizationName">
          </mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Work email</mat-label>
            <input matInput type="email" formControlName="email">
          </mat-form-field>
          <mat-form-field appearance="outline"><mat-label>Password (12+ characters)</mat-label>
            <input matInput type="password" formControlName="password">
          </mat-form-field>
          <button mat-flat-button color="primary" class="create-workspace-button" type="submit" [disabled]="registerForm.invalid || busy">
            Create workspace
          </button>
        </form>
      }
      <p class="auth-security-note">Secure sign-in for your Form Studio workspace</p>
    </section>
  </section>
</main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  readonly registerForm = this.fb.nonNullable.group({
    organizationName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]]
  });
  busy = false;
  registerMode = false;

  submit(): void {
    if (this.form.invalid) return;
    this.busy = true;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => { this.busy = false; void this.router.navigate(['/']); },
      error: () => { this.busy = false; }
    });
  }

  showRegister(event: Event): void {
    event.preventDefault();
    this.registerMode = !this.registerMode;
  }

  register(): void {
    if (this.registerForm.invalid) return;
    this.busy = true;
    const { organizationName, email, password } = this.registerForm.getRawValue();
    this.auth.register(organizationName, email, password).subscribe({
      next: () => {
        this.busy = false;
        this.notifications.show('New workspace created');
        void this.router.navigate(['/']);
      },
      error: () => { this.busy = false; }
    });
  }
}
