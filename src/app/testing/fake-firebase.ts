import { Provider } from '@angular/core';
import { Book } from '../interfaces/book';
import { AUTH_SDK, DB_SDK, FIREBASE_ENABLED } from '../services/firebase/tokens';

/** Фейковий Firestore: посилання — це рядки шляхів, тож параметри легко перевіряти. */
export function fakeDb(books: Book[] = []) {
  const batch = { set: vi.fn(), commit: vi.fn(async () => undefined) };
  return {
    db: 'DB',
    batch,
    collection: vi.fn((_db: unknown, path: string) => path),
    doc: vi.fn((parent: string, path?: string, id?: string) =>
      path ? `${path}/${id}` : `${parent}/auto`,
    ),
    query: vi.fn((ref: unknown, order: unknown) => ({ ref, order })),
    orderBy: vi.fn((field: string, direction: string) => `${field} ${direction}`),
    getDocs: vi.fn(async () => ({
      docs: books.map(({ id, ...data }) => ({ id, data: () => data })),
    })),
    getDoc: vi.fn(async () => ({ exists: (): boolean => true })),
    addDoc: vi.fn(async () => ({ id: 'new-id' })),
    setDoc: vi.fn(async () => undefined),
    deleteDoc: vi.fn(async () => undefined),
    writeBatch: vi.fn(() => batch),
  };
}

export const ADMIN_USER = { uid: 'u1', email: 'admin@example.com' };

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

export function firebaseProviders(db = fakeDb(), auth = fakeAuth(), enabled = true): Provider[] {
  return [
    { provide: FIREBASE_ENABLED, useValue: enabled },
    { provide: DB_SDK, useValue: async () => db },
    { provide: AUTH_SDK, useValue: async () => auth },
  ];
}
