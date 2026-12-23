import { STATUS } from '../enum/book-status.enum';
import { Book } from '../interfaces/book';

export const ADMIN_TEST_BOOKS: Book[] = [
  { id: 'a', title: 'Перша', price: 100, status: STATUS.SALE, photos: ['p1'], createdAt: 1 },
  {
    id: 'b',
    title: 'Друга',
    price: 200,
    photos: ['p2'],
    createdAt: 2,
    author: 'Автор',
    date: 2020,
    pages: 10,
  },
];
