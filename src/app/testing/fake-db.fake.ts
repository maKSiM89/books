import { Book } from '../interfaces/book';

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
    updateDoc: vi.fn(async () => undefined),
    writeBatch: vi.fn(() => batch),
  };
}
