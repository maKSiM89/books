import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { FIREBASE_ENABLED } from '../services/firebase/tokens';
import { AdminDialog } from './components/dialog/dialog';

@Component({
  selector: 'app-admin',
  imports: [RouterOutlet, RouterLink, AdminDialog],
  template: `
    @if (enabled) {
      <router-outlet />
      <app-admin-dialog />
    } @else {
      <main class="container section">
        <h1>Firebase не налаштовано</h1>
        <p>
          Адмін-панель запрацює, коли в <code>src/app/config.ts</code> буде заповнено налаштування
          Firebase (див. <code>FIREBASE.md</code>).
        </p>
        <a routerLink="/">← До магазину</a>
      </main>
    }
  `,
})
export class Admin {
  protected readonly enabled = inject(FIREBASE_ENABLED);
}
