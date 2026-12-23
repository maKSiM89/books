import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DB_SDK } from '../../services/firebase/tokens';
import { Book } from '../../interfaces/book';
import { BooksRepository } from '../../services/books.repository';
import { toBookDoc } from '../util/book-doc';

@Injectable({ providedIn: 'root' })
export class AdminBooksService {
  private readonly sdk = inject(DB_SDK);
  private readonly repository = inject(BooksRepository);
  private readonly http = inject(HttpClient);

  /** У порядку створення (як у магазині). */
  readonly books = signal<Book[]>([]);
  readonly status = signal<'loading' | 'ready' | 'error'>('loading');

  async load(): Promise<void> {
    this.status.set('loading');
    try {
      this.books.set(await this.repository.list());
      this.status.set('ready');
    } catch (e) {
      this.status.set('error');
      throw e;
    }
  }

  /** Створює книгу, а якщо в неї вже є id — повністю перезаписує документ. */
  async save(book: Book): Promise<void> {
    const { db, addDoc, collection, doc, setDoc } = await this.sdk();
    const data = toBookDoc(book, book.createdAt ?? Date.now());
    const { id } = book;
    if (id) {
      await setDoc(doc(db, 'books', id), data);
      this.books.update((list) => list.map((b) => (b.id === id ? { ...data, id } : b)));
    } else {
      const created = await addDoc(collection(db, 'books'), data);
      this.books.update((list) => [...list, { ...data, id: created.id }]);
    }
  }

  async remove(id: string): Promise<void> {
    const { db, deleteDoc, doc } = await this.sdk();
    await deleteDoc(doc(db, 'books', id));
    this.books.update((list) => list.filter((b) => b.id !== id));
  }

  /** Разове перенесення data/books.json у порожню колекцію (одним атомарним пакетом). */
  async importBooks(): Promise<void> {
    // Повторна перевірка: колекцію могли заповнити в іншій вкладці.
    await this.load();
    if (this.books().length) return;
    const file = await firstValueFrom(this.http.get<{ books: Book[] }>('data/books.json'));
    const { db, collection, doc, writeBatch } = await this.sdk();
    const batch = writeBatch(db);
    const start = Date.now();
    file.books.forEach((book, i) =>
      batch.set(doc(collection(db, 'books')), toBookDoc(book, start + i)),
    );
    await batch.commit();
    await this.load();
  }
}
