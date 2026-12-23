import { STATUS } from '../enum/book-status.enum';

export type BookStatus = (typeof STATUS)[keyof typeof STATUS];
