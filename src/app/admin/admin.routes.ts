import { Routes } from '@angular/router';
import { Admin } from './admin';
import { Dashboard } from './components/dashboard/dashboard';
import { Login } from './components/login/login';
import { adminGuard } from './guards/admin.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: Admin,
    title: 'Адмін-панель — Книжковий Миколай',
    children: [
      { path: '', component: Dashboard, canActivate: [adminGuard] },
      { path: 'login', component: Login },
      { path: '**', redirectTo: '' },
    ],
  },
];
