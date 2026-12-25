import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { Book } from '../../interfaces/book';
import { SITE_CONFIG } from '../../config';
import { num } from '../../util/format';
import { normalizePhone } from '../../util/phone';
import { ToastService } from '../../services/toast.service';
import { BooksService } from '../../services/books.service';

@Component({
  selector: 'app-buy-dialog',
  imports: [FormField],
  templateUrl: './buy-dialog.html',
  styleUrl: './buy-dialog.scss',
})
export class BuyDialog {
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private readonly toast = inject(ToastService);
  private readonly books = inject(BooksService);
  private book: Book | null = null;
  /** Уже заброньована книга: повтор після збою відправки не бронює її вдруге. */
  private reservedBook: Book | null = null;

  private readonly model = signal({ name: '', phone: '' });
  protected readonly orderForm = form(this.model, (p) => {
    validate(p.name, ({ value }) =>
      value().trim() ? undefined : { kind: 'required', message: "Введіть, будь ласка, ім'я." },
    );
    validate(p.phone, ({ value }) =>
      normalizePhone(value())
        ? undefined
        : { kind: 'phone', message: 'Введіть український номер у форматі +380XXXXXXXXX' },
    );
  });

  protected readonly sending = signal(false);
  protected readonly label = signal('');
  private readonly sendError = signal('');

  /** Перша помилка валідації (після спроби відправки) або помилка мережі. */
  protected readonly error = computed(() => {
    const invalid = [this.orderForm.name(), this.orderForm.phone()].find(
      (f) => f.touched() && f.invalid(),
    );
    return invalid?.errors()[0]?.message ?? this.sendError();
  });

  open(book: Book): void {
    this.book = book;
    this.label.set(`«${book.title}» — ${num(book.price)} ${SITE_CONFIG.CURRENCY}`);
    this.sendError.set('');
    this.model.set({ name: '', phone: '' });
    this.orderForm().reset();
    this.dlg().nativeElement.showModal();
    this.nameInput().nativeElement.focus();
  }

  protected onSubmit(e: Event): void {
    e.preventDefault();
    this.sendError.set('');
    void submit(this.orderForm, async () => {
      this.sending.set(true);
      const book = this.book;
      try {
        if (book && book !== this.reservedBook) {
          await this.books.reserve(book);
          this.reservedBook = book;
        }
        const F = SITE_CONFIG.GOOGLE_FORM;
        const { name, phone } = this.model();
        // no-cors: відповідь Google прочитати не можна, помилку видно лише при збої мережі
        await fetch(`https://docs.google.com/forms/d/e/${F.ID}/formResponse`, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({
            [F.NAME]: name.trim(),
            [F.PHONE]: normalizePhone(phone) ?? phone,
            [F.BOOK]: book?.title ?? '',
          }),
        });
        this.dlg().nativeElement.close();
        this.toast.show(
          'Дякуємо! Замовлення надіслано — ми вам зателефонуємо, щоб узгодити деталі.',
        );
      } catch {
        this.sendError.set(
          book === this.reservedBook
            ? 'Не вдалося надіслати. Спробуйте ще раз за хвилину.'
            : 'Не вдалося забронювати. Можливо, книгу вже замовили: оновіть сторінку або спробуйте за хвилину.',
        );
      } finally {
        this.sending.set(false);
      }
    });
  }
}
