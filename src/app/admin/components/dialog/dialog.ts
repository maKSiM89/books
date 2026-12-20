import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { DialogService } from '../../services/dialog.service';

@Component({
  selector: 'app-admin-dialog',
  templateUrl: './dialog.html',
  styleUrls: ['../../admin.scss', './dialog.scss'],
})
export class AdminDialog {
  protected readonly dialog = inject(DialogService);
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const el = this.element().nativeElement;
      if (this.dialog.data()) {
        if (!el.open) el.showModal();
      } else if (el.open) {
        el.close();
      }
    });
  }

  /** Escape: закриваємо через сервіс, щоб проміс отримав відповідь. */
  protected onCancel(e: Event): void {
    e.preventDefault();
    this.dialog.close(false);
  }
}
