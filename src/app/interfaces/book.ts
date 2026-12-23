import { BookStatus } from '../types/book-status.type';

export interface Book {
  /** ID документа та час створення — лише для книг із Firestore. */
  id?: string;
  createdAt?: number;
  photos?: string[];
  title: string;
  author?: string;
  date?: number | string;
  pages?: number | string;
  price: number | string;
  status?: BookStatus;
}
