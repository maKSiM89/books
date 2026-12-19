import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { form, FormField, submit, validate } from '@angular/forms/signals';
import { Book } from './models';
import { SITE_CONFIG } from './config';
import { num } from './util/format';
import { normalizePhone } from './util/phone';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-buy-dialog',
  imports: [FormField],
  template: `
    <dialog class="modal" #dlg aria-labelledby="buy-title">
      <form class="modal__box" novalidate (submit)="onSubmit($event)">
        <button type="button" class="modal__close" aria-label="Закрити" (click)="dlg.close()">×</button>
        <h3 id="buy-title">Придбати книгу</h3>
        <p class="modal__book">{{ label() }}</p>
        <label for="name">Ваше ім'я</label>
        <input id="name" #nameInput type="text" autocomplete="name" placeholder="Ім'я" [formField]="orderForm.name">
        <label for="phone">Ваш номер телефону</label>
        <input id="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+380 XX XXX XX XX"
          [formField]="orderForm.phone">
        <p class="error" role="alert">{{ error() }}</p>
        <p class="small">Організатори зателефонують, щоб домовитися про оплату та передачу книги. Ваші дані бачать лише організатори.</p>
        <button type="submit" class="btn btn--gold btn--block" [disabled]="sending()">{{ sending() ? 'Надсилаємо…' : 'Замовити' }}</button>
      </form>
    </dialog>`,
})
export class BuyDialog {
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');
  private readonly toast = inject(ToastService);
  private book: Book | null = null;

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
    const invalid = [this.orderForm.name(), this.orderForm.phone()].find((f) => f.touched() && f.invalid());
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
      try {
        const F = SITE_CONFIG.GOOGLE_FORM;
        const { name, phone } = this.model();
        // no-cors: відповідь Google прочитати не можна, помилку видно лише при збої мережі
        await fetch(`https://docs.google.com/forms/d/e/${F.ID}/formResponse`, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({
            [F.NAME]: name.trim(),
            [F.PHONE]: normalizePhone(phone) ?? phone,
            [F.BOOK]: this.book?.title ?? '',
          }),
        });
        this.dlg().nativeElement.close();
        this.toast.show('Дякуємо! Замовлення надіслано — ми вам зателефонуємо, щоб узгодити деталі.');
      } catch {
        this.sendError.set('Не вдалося надіслати. Спробуйте ще раз за хвилину.');
      } finally {
        this.sending.set(false);
      }
    });
  }
}
