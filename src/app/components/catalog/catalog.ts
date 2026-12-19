import { Component, computed, inject, output, signal } from '@angular/core';
import { BooksService } from './books.service';
import { BookCard } from './book-card';
import { Book, STATUS } from './models';
import { norm, num } from './util/format';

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
  template: `
    <section class="section" id="books" aria-labelledby="books-title">
      <div class="container">
        <div class="section__head">
          <h2 id="books-title">Каталог книг</h2>
          <div class="filters">
            <input type="search" placeholder="Пошук за назвою…" aria-label="Пошук за назвою"
              [value]="query()" (input)="onQuery($event)">
            <select aria-label="Сортування" (change)="onSort($event)">
              <option value="default">За замовчуванням</option>
              <option value="price-asc">Спершу дешевші</option>
              <option value="price-desc">Спершу дорожчі</option>
            </select>
          </div>
        </div>
        @if (svc.error()) {
          <p class="notice">Не вдалося завантажити список книг. Оновіть сторінку або спробуйте пізніше.</p>
        }
        <div class="grid" aria-live="polite">
          @if (svc.loading()) {
            <div class="card card--skeleton"></div><div class="card card--skeleton"></div><div class="card card--skeleton"></div>
          }
          @for (it of list(); track it.i) {
            <app-book-card [book]="it.b" [index]="it.i" (buy)="buy.emit(it.b)" />
          }
        </div>
        @if (!svc.loading() && !svc.error() && list().length === 0) {
          <p class="empty">Книг за цим запитом немає. Миколай уже шукає ще 📚</p>
        }
      </div>
    </section>`,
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
