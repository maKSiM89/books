import { inject, Injectable } from '@angular/core';
import { DB_SDK } from './firebase/tokens';
import { Book } from '../interfaces/book';

/** Читання книг із Firestore (спільне для магазину й адмінки). */
@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly sdk = inject(DB_SDK);

  async list(): Promise<Book[]> {
    const { db, collection, getDocs, orderBy, query } = await this.sdk();
    const snapshot = await getDocs(query(collection(db, 'books'), orderBy('createdAt', 'asc')));
    return snapshot.docs.map((d) => ({ ...(d.data() as Book), id: d.id }));
  }
}
