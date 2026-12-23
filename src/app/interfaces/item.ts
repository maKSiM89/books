import { Book } from './book';

/** `i` — індекс у масиві (ID книги, для кольору обкладинки). */
export interface Item {
  b: Book;
  i: number;
}
