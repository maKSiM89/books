import { ADMIN_USER } from '../constants/admin-user.const';

export function fakeAuth(signedIn = false) {
  const auth = {
    currentUser: (signedIn ? ADMIN_USER : null) as { uid: string; email: string | null } | null,
    authStateReady: vi.fn(async () => undefined),
  };
  return {
    auth,
    signInWithEmailAndPassword: vi.fn(async () => ({
      user: ADMIN_USER,
    })),
    signOut: vi.fn(async () => undefined),
  };
}
