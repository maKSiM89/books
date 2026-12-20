import { Provider } from '@angular/core';
import { AUTH_SDK, DB_SDK, FIREBASE_ENABLED } from '../firebase/tokens';
import { Book } from '../models';

/** Фейковий Firestore: посилання — це рядки шляхів, тож параметри легко перевіряти. */
export function fakeDb(books: Book[] = []) {
  const batch = { set: vi.fn(), commit: vi.fn(async () => {}) };
  return {
    db: 'DB',
    batch,
    collection: vi.fn((_db: unknown, path: string) => path),
    doc: vi.fn((parent: string, path?: string, id?: string) => (path ? `${path}/${id}` : `${parent}/auto`)),
    query: vi.fn((ref: unknown, order: unknown) => ({ ref, order })),
    orderBy: vi.fn((field: string, direction: string) => `${field} ${direction}`),
    getDocs: vi.fn(async (_query: unknown) => ({
      docs: books.map(({ id, ...data }) => ({ id, data: () => data })),
    })),
    getDoc: vi.fn(async (_ref: unknown) => ({ exists: (): boolean => true })),
    addDoc: vi.fn(async (_ref: unknown, _data: unknown) => ({ id: 'new-id' })),
    setDoc: vi.fn(async (_ref: unknown, _data: unknown) => {}),
    deleteDoc: vi.fn(async (_ref: unknown) => {}),
    writeBatch: vi.fn(() => batch),
  };
}

export const ADMIN_USER = { uid: 'u1', email: 'admin@example.com' };

export function fakeAuth(signedIn = false) {
  const auth = {
    currentUser: (signedIn ? ADMIN_USER : null) as { uid: string; email: string | null } | null,
    authStateReady: vi.fn(async () => {}),
  };
  return {
    auth,
    signInWithEmailAndPassword: vi.fn(async (_auth: unknown, _email: string, _password: string) => ({
      user: ADMIN_USER,
    })),
    signOut: vi.fn(async (_auth: unknown) => {}),
  };
}

export function firebaseProviders(db = fakeDb(), auth = fakeAuth(), enabled = true): Provider[] {
  return [
    { provide: FIREBASE_ENABLED, useValue: enabled },
    { provide: DB_SDK, useValue: async () => db },
    { provide: AUTH_SDK, useValue: async () => auth },
  ];
}
