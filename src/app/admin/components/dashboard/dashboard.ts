import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SITE_CONFIG } from '../../../config';
import { Book } from '../../../interfaces/book';
import { AdminBooksService } from '../../services/admin-books.service';
import { AuthService } from '../../services/auth.service';
import { DialogService } from '../../services/dialog.service';
import { reason } from '../../util/reason';
import { BookForm } from '../book-form/book-form';
import { BookStatus } from '../../../types/book-status.type';
import { STATUS } from '../../../enum/book-status.enum';
import { STATUS_LABELS } from '../../../constants/book-status-labels.const';
import { ADMIN_PAGE_SIZE } from '../../../constants/admin-page-size.const';
import { ADMIN_SORT_COMPARATORS } from '../../../constants/admin-sort-comparators.const';
import { ADMIN_SORT_LABELS } from '../../../constants/admin-sort-labels.const';
import { AdminSortMode } from '../../../types/admin-sort-mode.type';
import { StatusFilter } from '../../../types/status-filter.type';
import { norm } from '../../../util/format';

@Component({
  selector: 'app-admin-dashboard',
  imports: [BookForm, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['../../admin.scss', './dashboard.scss'],
})
export class Dashboard {
  protected readonly svc = inject(AdminBooksService);
  protected readonly auth = inject(AuthService);
  private readonly dialog = inject(DialogService);
  private readonly router = inject(Router);

  protected readonly currency = SITE_CONFIG.CURRENCY;
  protected readonly labels = STATUS_LABELS;
  protected readonly statusOptions = Object.values(STATUS);
  protected readonly sortLabels = ADMIN_SORT_LABELS;
  protected readonly sortOptions = Object.keys(ADMIN_SORT_LABELS) as AdminSortMode[];

  protected readonly query = signal('');
  protected readonly statusFilter = signal<StatusFilter>('all');
  protected readonly sort = signal<AdminSortMode>('newest');
  private readonly page = signal(1);

  /** Відфільтровані й відсортовані книги (за замовчуванням нові — зверху). */
  protected readonly books = computed(() => {
    const q = norm(this.query());
    const status = this.statusFilter();
    const list = [...this.svc.books()]
      .reverse()
      .filter(
        (b) =>
          (status === 'all' || this.status(b) === status) &&
          (norm(b.title).includes(q) || norm(b.author).includes(q)),
      );
    const cmp = ADMIN_SORT_COMPARATORS[this.sort()];
    return cmp ? list.sort(cmp) : list;
  });
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.books().length / ADMIN_PAGE_SIZE)),
  );
  /** Не більше за pageCount: після видалення сторінка могла зникнути. */
  protected readonly currentPage = computed(() => Math.min(this.page(), this.pageCount()));
  protected readonly pageBooks = computed(() => {
    const start = (this.currentPage() - 1) * ADMIN_PAGE_SIZE;
    return this.books().slice(start, start + ADMIN_PAGE_SIZE);
  });
  /** null — список; {} — нова книга; { book } — редагування. */
  protected readonly editing = signal<{ book?: Book } | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    void this.load();
  }

  protected status(book: Book): BookStatus {
    return book.status ?? STATUS.SALE;
  }

  protected onQuery(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
    this.page.set(1);
  }

  protected onStatusFilter(e: Event): void {
    this.statusFilter.set((e.target as HTMLSelectElement).value as StatusFilter);
    this.page.set(1);
  }

  protected onSort(e: Event): void {
    this.sort.set((e.target as HTMLSelectElement).value as AdminSortMode);
    this.page.set(1);
  }

  protected resetFilters(): void {
    this.query.set('');
    this.statusFilter.set('all');
    this.page.set(1);
  }

  protected goTo(page: number): void {
    this.page.set(page);
  }

  protected load(): Promise<void> {
    return this.run('Не вдалося завантажити книги', () => this.svc.load());
  }

  protected importBooks(): Promise<void> {
    return this.run('Не вдалося імпортувати книги', () => this.svc.importBooks());
  }

  protected async remove(book: Book): Promise<void> {
    const confirmed = await this.dialog.confirm(
      'Видалити книгу?',
      `«${book.title}» буде видалено назавжди.`,
      'Видалити',
    );
    if (!confirmed) return;
    await this.run('Не вдалося видалити книгу', async () => {
      await this.svc.remove(book.id!);
      void this.dialog.alert('Книгу видалено', `«${book.title}» більше не показується в магазині.`);
    });
  }

  protected logout(): Promise<void> {
    return this.run('Не вдалося вийти', async () => {
      await this.auth.logout();
      await this.router.navigateByUrl('/admin/login');
    });
  }

  /** Виконує дію; помилку сервера показує в діалозі. */
  private async run(errorTitle: string, action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (e) {
      void this.dialog.alert(errorTitle, reason(e));
    } finally {
      this.busy.set(false);
    }
  }
}
