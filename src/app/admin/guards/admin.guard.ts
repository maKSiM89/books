import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { FIREBASE_ENABLED } from '../../services/firebase/tokens';
import { AuthService } from '../services/auth.service';
import { DialogService } from '../services/dialog.service';
import { reason } from '../util/reason';

export const adminGuard: CanActivateFn = async () => {
  // Без налаштованого Firebase компонент Admin показує повідомлення замість дочірніх сторінок.
  if (!inject(FIREBASE_ENABLED)) return true;
  const auth = inject(AuthService);
  const router = inject(Router);
  const dialog = inject(DialogService);
  try {
    if (await auth.restore()) return true;
  } catch (e) {
    void dialog.alert('Не вдалося перевірити доступ', reason(e));
  }
  return router.parseUrl('/admin/login');
};
