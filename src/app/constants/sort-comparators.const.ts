import { Item } from '../interfaces/item';
import { SortMode } from '../types/sort-mode.type';
import { num } from '../util/format';

export const COMPARATORS: Record<SortMode, ((a: Item, c: Item) => number) | null> = {
  default: null,
  'price-asc': (a, c) => num(a.b.price) - num(c.b.price),
  'price-desc': (a, c) => num(c.b.price) - num(a.b.price),
};
