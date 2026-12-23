import { STATUS } from '../../enum/book-status.enum';
import { Book } from '../../interfaces/book';
import { num } from '../../util/format';

/** Документ books/{id}. Порожні необов'язкові поля пропускаємо: Firestore не приймає undefined. */
export function toBookDoc(book: Book, createdAt: number): Omit<Book, 'id'> {
  const author = book.author?.trim();
  const date = String(book.date ?? '').trim();
  const pages = num(book.pages ?? '');
  return {
    title: book.title.trim(),
    price: num(book.price),
    status: book.status ?? STATUS.SALE,
    photos: book.photos ?? [],
    createdAt,
    ...(author && { author }),
    ...(date && { date: /^\d+$/.test(date) ? Number(date) : date }),
    ...(pages && { pages }),
  };
}
