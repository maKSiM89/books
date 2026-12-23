import { BookStatus } from '../types/book-status.type';
import { STATUS } from '../enum/book-status.enum';

export const STATUS_LABELS: Record<BookStatus, string> = {
  [STATUS.SALE]: 'Продаж',
  [STATUS.PENDING]: 'В обробці',
  [STATUS.SOLD]: 'Сплачено',
};
