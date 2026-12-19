import { Component, computed, inject, output, signal } from '@angular/core';
import { BooksService } from '../../services/books.service';
import { BookCard } from '../book-card/book-card';
import { Book, STATUS } from '../../models';
import { norm, num } from '../../util/format';

type SortMode = 'default' | 'price-asc' | 'price-desc';
/** `i` — індекс у масиві (ID книги, для кольору обкладинки). */
interface Item {
  b: Book;
  i: number;
}

const COMPARATORS: Record<SortMode, ((a: Item, c: Item) => number) | null> = {
  default: null,
  'price-asc': (a, c) => num(a.b.price) - num(c.b.price),
  'price-desc': (a, c) => num(c.b.price) - num(a.b.price),
};

@Component({
  selector: 'app-catalog',
  imports: [BookCard],
  templateUrl: './catalog.html',
  styleUrl: './catalog.scss',
})
export class Catalog {
  protected readonly svc = inject(BooksService);
  readonly buy = output<Book>();
  protected readonly query = signal('');
  protected readonly sort = signal<SortMode>('default');

  protected readonly list = computed(() => {
    const q = norm(this.query());
    const items = this.svc
      .books()
      .map((b, i): Item => ({ b, i }))
      .filter(({ b }) => norm(b.status) !== STATUS.SOLD && norm(b.title).includes(q));
    const cmp = COMPARATORS[this.sort()];
    if (cmp) items.sort(cmp);
    // Заброньовані — в кінець (сортування стабільне, тож порядок усередині груп зберігається).
    return items.sort((a, c) => +(norm(a.b.status) === STATUS.PENDING) - +(norm(c.b.status) === STATUS.PENDING));
  });

  protected onQuery(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
  }

  protected onSort(e: Event): void {
    this.sort.set((e.target as HTMLSelectElement).value as SortMode);
  }
}
