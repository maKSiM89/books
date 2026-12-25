import { Book } from '../interfaces/book';
import { AdminSortMode } from '../types/admin-sort-mode.type';
import { num } from '../util/format';

/** `null` — залишити вхідний порядок (нові зверху). */
export const ADMIN_SORT_COMPARATORS: Record<AdminSortMode, ((a: Book, c: Book) => number) | null> = {
  newest: null,
  oldest: (a, c) => (a.createdAt ?? 0) - (c.createdAt ?? 0),
  title: (a, c) => a.title.localeCompare(c.title, 'uk'),
  'price-asc': (a, c) => num(a.price) - num(c.price),
  'price-desc': (a, c) => num(c.price) - num(a.price),
};
