import { Routes } from '@angular/router';
import { authGuard } from './core/route-guards';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then(module => module.LoginComponent) },
  { path: 'public/:token', loadComponent: () => import('./features/public-form/public-form.component').then(module => module.PublicFormComponent) },
  { path: 'editor/:id', canActivate: [authGuard], loadComponent: () => import('./features/editor/editor.component').then(module => module.EditorComponent) },
  { path: '', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(module => module.DashboardComponent) },
  { path: '**', redirectTo: '' }
];
