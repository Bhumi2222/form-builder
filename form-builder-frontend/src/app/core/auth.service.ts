import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';
import { ApiEnvelope, User } from '../models/form.models';

interface AuthData {
  accessToken: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = '/api/auth';
  private accessToken: string | null = null;
  private refreshRequest: Observable<boolean> | null = null;
  readonly user = signal<User | null>(null);

  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string): Observable<User> {
    return this.http.post<ApiEnvelope<AuthData>>(`${this.baseUrl}/login`, { email, password }).pipe(
      tap(response => this.accept(response.data)),
      map(response => response.data.user)
    );
  }

  register(organizationName: string, email: string, password: string): Observable<ApiEnvelope<AuthData>> {
    return this.http.post<ApiEnvelope<AuthData>>(`${this.baseUrl}/register`, {
      organizationName, email, password
    }).pipe(tap(response => this.accept(response.data)));
  }

  ensureSession(): Observable<boolean> {
    if (this.user()) return of(true);
    return this.refreshSession();
  }

  refreshSession(): Observable<boolean> {
    if (!this.refreshRequest) {
      this.refreshRequest = this.http.post<ApiEnvelope<AuthData>>(`${this.baseUrl}/refresh`, {}).pipe(
        tap(response => this.accept(response.data)),
        map(() => true),
        catchError(() => {
          this.accessToken = null;
          this.user.set(null);
          return of(false);
        }),
        finalize(() => { this.refreshRequest = null; }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.refreshRequest;
  }

  token(): string | null {
    return this.accessToken;
  }

  logout(): void {
    this.accessToken = null;
    this.user.set(null);
    this.http.post<ApiEnvelope<unknown>>(`${this.baseUrl}/logout`, {}).subscribe();
  }

  private accept(auth: AuthData): void {
    this.accessToken = auth.accessToken;
    this.user.set(auth.user);
  }
}
