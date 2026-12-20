import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService, loginError } from '../../services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [FormField, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['../../admin.scss', './login.scss'],
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly model = signal({ email: '', password: '' });
  protected readonly loginForm = form(this.model, (p) => {
    required(p.email, { message: 'Введіть email.' });
    required(p.password, { message: 'Введіть пароль.' });
  });
  protected readonly sending = signal(false);
  protected readonly error = signal('');

  protected onSubmit(e: Event): void {
    e.preventDefault();
    this.error.set('');
    void submit(this.loginForm, async () => {
      this.sending.set(true);
      try {
        const { email, password } = this.model();
        await this.auth.login(email.trim(), password);
        await this.router.navigateByUrl('/admin');
      } catch (err) {
        this.error.set(loginError(err));
      } finally {
        this.sending.set(false);
      }
    });
  }
}
