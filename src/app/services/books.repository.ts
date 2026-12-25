import { inject, Injectable } from '@angular/core';
import { DB_SDK } from './firebase/tokens';
import { Book } from '../interfaces/book';
import { STATUS } from '../enum/book-status.enum';

/** Книги у Firestore: читання (магазин і адмінка) та бронювання покупцем. */
@Injectable({ providedIn: 'root' })
export class BooksRepository {
  private readonly sdk = inject(DB_SDK);

  async list(): Promise<Book[]> {
    const { db, collection, getDocs, orderBy, query } = await this.sdk();
    const snapshot = await getDocs(query(collection(db, 'books'), orderBy('createdAt', 'asc')));
    return snapshot.docs.map((d) => ({ ...(d.data() as Book), id: d.id }));
  }

  /** Правила Firestore відхилять запис, якщо книга вже не в продажу. */
  async reserve(id: string): Promise<void> {
    const { db, doc, updateDoc } = await this.sdk();
    await updateDoc(doc(db, 'books', id), { status: STATUS.PENDING });
  }
}
