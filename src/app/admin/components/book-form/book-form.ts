import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { Book } from '../../../interfaces/book';
import { num } from '../../../util/format';
import { AdminBooksService } from '../../services/admin-books.service';
import { DialogService } from '../../services/dialog.service';
import { reason } from '../../util/reason';
import { MAX_PHOTOS, MAX_PHOTOS_CHARS, resizeImage } from '../../util/resize-image';
import { BookStatus } from '../../../types/book-status.type';
import { STATUS } from '../../../enum/book-status.enum';
import { STATUS_LABELS } from '../../../constants/book-status-labels.const';

@Component({
  selector: 'app-book-form',
  imports: [FormField],
  templateUrl: './book-form.html',
  styleUrls: ['../../admin.scss', './book-form.scss'],
})
export class BookForm {
  /** Книга для редагування; без неї форма створює нову. */
  readonly book = input<Book>();
  readonly closed = output<void>();

  private readonly books = inject(AdminBooksService);
  private readonly dialog = inject(DialogService);

  protected readonly statuses = Object.entries(STATUS_LABELS);
  protected readonly maxPhotos = MAX_PHOTOS;

  private readonly model = linkedSignal(() => {
    const b = this.book();
    return {
      title: b?.title ?? '',
      price: String(b?.price ?? ''),
      status: (b?.status ?? STATUS.SALE) as string,
      author: b?.author ?? '',
      date: String(b?.date ?? ''),
      pages: String(b?.pages ?? ''),
    };
  });
  protected readonly bookForm = form(this.model, (p) => {
    validate(p.title, ({ value }) =>
      value().trim() ? undefined : { kind: 'required', message: 'Введіть назву книги.' },
    );
    maxLength(p.title, 300, { message: 'Назва — не довше 300 символів.' });
    validate(p.price, ({ value }) =>
      /^\s*\d+([.,]\d+)?\s*$/.test(value()) && num(value()) > 0
        ? undefined
        : { kind: 'price', message: 'Введіть ціну — число, більше за нуль.' },
    );
    validate(p.status, ({ value }) =>
      value() ? undefined : { kind: 'required', message: 'Оберіть статус.' },
    );
    maxLength(p.author, 300, { message: 'Автор — не довше 300 символів.' });
    maxLength(p.date, 50, { message: 'Рік — не довше 50 символів.' });
    validate(p.pages, ({ value }) =>
      /^\s*([1-9]\d*)?\s*$/.test(value())
        ? undefined
        : { kind: 'pages', message: 'Кількість сторінок — ціле число.' },
    );
  });

  protected readonly photos = linkedSignal(() => [...(this.book()?.photos ?? [])]);
  protected readonly photoError = signal('');
  protected readonly processing = signal(false);
  protected readonly saving = signal(false);
  private readonly submitted = signal(false);
  protected readonly noPhotos = computed(() => this.submitted() && !this.photos().length);

  protected async addPhotos(e: Event): Promise<void> {
    const fileInput = e.target as HTMLInputElement;
    const files = Array.from(fileInput.files ?? []);
    fileInput.value = '';
    this.photoError.set('');
    this.processing.set(true);
    for (const file of files) {
      if (this.photos().length >= MAX_PHOTOS) {
        this.photoError.set(`Можна додати не більше ${MAX_PHOTOS} фото.`);
        break;
      }
      let url: string;
      try {
        url = await resizeImage(file);
      } catch {
        this.photoError.set(`Не вдалося прочитати фото «${file.name}». Спробуйте JPEG або PNG.`);
        continue;
      }
      if (this.photos().join('').length + url.length > MAX_PHOTOS_CHARS) {
        this.photoError.set(
          'Фото займають забагато місця. Приберіть одне з фото або виберіть менше.',
        );
        break;
      }
      this.photos.update((list) => [...list, url]);
    }
    this.processing.set(false);
  }

  protected removePhoto(index: number): void {
    this.photos.update((list) => list.filter((_, i) => i !== index));
    this.photoError.set('');
  }

  protected onSubmit(e: Event): void {
    e.preventDefault();
    this.submitted.set(true);
    void submit(this.bookForm, async () => {
      if (!this.photos().length) return;
      this.saving.set(true);
      const { title, price, status, author, date, pages } = this.model();
      try {
        await this.books.save({
          id: this.book()?.id,
          createdAt: this.book()?.createdAt,
          title,
          price,
          author,
          date,
          pages,
          status: status as BookStatus,
          photos: this.photos(),
        });
        void this.dialog.alert(
          this.book() ? 'Зміни збережено' : 'Книгу додано',
          `«${title.trim()}»`,
        );
        this.closed.emit();
      } catch (err) {
        void this.dialog.alert('Не вдалося зберегти книгу', reason(err));
      } finally {
        this.saving.set(false);
      }
    });
  }
}
