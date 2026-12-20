export const STATUS = { SALE: 'sell', PENDING: 'progress', SOLD: 'sold' } as const;

export type BookStatus = (typeof STATUS)[keyof typeof STATUS];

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
