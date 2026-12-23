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
  /** Нові — зверху. */
  protected readonly books = computed(() => [...this.svc.books()].reverse());
  /** null — список; {} — нова книга; { book } — редагування. */
  protected readonly editing = signal<{ book?: Book } | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    void this.load();
  }

  protected status(book: Book): BookStatus {
    return book.status ?? STATUS.SALE;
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
