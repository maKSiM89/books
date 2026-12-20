import { Routes } from '@angular/router';
import { Shop } from './components/shop/shop';

export const routes: Routes = [
  { path: '', component: Shop },
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  { path: '**', redirectTo: '' },
];
