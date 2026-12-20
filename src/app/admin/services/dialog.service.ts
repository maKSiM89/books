import { Injectable, signal } from '@angular/core';

export interface DialogData {
  title: string;
  message: string;
  /** Якщо задано — це запит підтвердження з кнопкою «Скасувати». */
  confirmLabel?: string;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  readonly data = signal<DialogData | null>(null);
  private resolve?: (ok: boolean) => void;

  alert(title: string, message: string): Promise<boolean> {
    return this.open({ title, message });
  }

  confirm(title: string, message: string, confirmLabel: string): Promise<boolean> {
    return this.open({ title, message, confirmLabel });
  }

  close(ok: boolean): void {
    this.data.set(null);
    this.resolve?.(ok);
    this.resolve = undefined;
  }

  private open(data: DialogData): Promise<boolean> {
    this.close(false);
    this.data.set(data);
    return new Promise((resolve) => (this.resolve = resolve));
  }
}
