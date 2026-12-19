import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast',
  template: `<div class="toast" [class.show]="t.visible()" role="status" aria-live="polite">{{ t.message() }}</div>`,
})
export class Toast {
  protected readonly t = inject(ToastService);
}
