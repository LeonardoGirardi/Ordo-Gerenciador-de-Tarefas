import type { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },

  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Entrar · Ordo',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Criar conta · Ordo',
    loadComponent: () =>
      import('./pages/register/register.component').then((m) => m.RegisterComponent),
  },

  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layouts/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: 'home',
        title: 'Início · Ordo',
        loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'kanban',
        title: 'Quadro · Ordo',
        loadComponent: () =>
          import('./pages/kanban/kanban.component').then((m) => m.KanbanComponent),
      },
      {
        path: 'calendar',
        title: 'Calendário · Ordo',
        loadComponent: () =>
          import('./pages/calendar/calendar.component').then((m) => m.CalendarComponent),
      },
      {
        path: 'profile',
        title: 'Perfil · Ordo',
        loadComponent: () =>
          import('./pages/user-profile/user-profile.component').then((m) => m.UserProfileComponent),
      },
    ],
  },

  { path: '**', redirectTo: 'home' },
];
