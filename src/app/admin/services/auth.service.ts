import { inject, Injectable, signal } from '@angular/core';
import { AUTH_SDK, DB_SDK } from '../../services/firebase/tokens';
import { reason } from '../util/reason';

const WRONG_CREDENTIALS = 'Неправильний email або пароль.';
const LOGIN_ERRORS: Record<string, string> = {
  'auth/invalid-credential': WRONG_CREDENTIALS,
  'auth/invalid-email': WRONG_CREDENTIALS,
  'auth/user-not-found': WRONG_CREDENTIALS,
  'auth/wrong-password': WRONG_CREDENTIALS,
  'auth/too-many-requests': 'Забагато спроб входу. Зачекайте трохи й спробуйте знову.',
  'auth/network-request-failed': 'Немає зв’язку з сервером. Перевірте інтернет і спробуйте знову.',
};

export const loginError = (e: unknown): string =>
  LOGIN_ERRORS[(e as { code?: string } | null)?.code ?? ''] ?? reason(e);

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authSdk = inject(AUTH_SDK);
  private readonly dbSdk = inject(DB_SDK);

  /** Email адміністратора, що увійшов, або порожній рядок. */
  readonly email = signal('');

  async login(email: string, password: string): Promise<void> {
    const { auth, signInWithEmailAndPassword } = await this.authSdk();
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    if (!(await this.accept(user))) throw new Error('Цей користувач не є адміністратором.');
  }

  /** Відновлює збережену сесію; true — увійшов адміністратор. */
  async restore(): Promise<boolean> {
    const { auth } = await this.authSdk();
    await auth.authStateReady();
    return auth.currentUser ? this.accept(auth.currentUser) : false;
  }

  async logout(): Promise<void> {
    const { auth, signOut } = await this.authSdk();
    await signOut(auth);
    this.email.set('');
  }

  /** Пускає лише користувачів, для яких існує документ admins/{uid}; решту розлогінює. */
  private async accept(user: { uid: string; email: string | null }): Promise<boolean> {
    let isAdmin: boolean;
    try {
      const { db, doc, getDoc } = await this.dbSdk();
      isAdmin = (await getDoc(doc(db, 'admins', user.uid))).exists();
    } catch (e) {
      await this.logout();
      throw e;
    }
    if (!isAdmin) {
      await this.logout();
      return false;
    }
    this.email.set(user.email ?? '');
    return true;
  }
}
