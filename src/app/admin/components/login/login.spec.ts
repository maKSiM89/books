import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { type, submitForm } from '../../../testing/dom';
import { fakeAuth } from '../../../testing/fake-auth.fake';
import { fakeDb } from '../../../testing/fake-db.fake';
import { firebaseProviders } from '../../../testing/firebase-providers.fake';
import { Login } from './login';

function setup() {
  const auth = fakeAuth();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), ...firebaseProviders(fakeDb(), auth)],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(Login);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const submit = async () => {
    submitForm(el);
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const fill = () => {
    type(el, 'input[type=email]', ' admin@example.com ');
    type(el, 'input[type=password]', 'secret');
  };
  const texts = (selector: string) =>
    [...el.querySelectorAll(selector)].map((n) => n.textContent!.trim());
  return { auth, navigate, el, submit, fill, texts };
}

describe('Login', () => {
  it('should require an email and a password', async () => {
    const { submit, texts } = setup();

    await submit();

    expect(texts('.error')).toEqual(expect.arrayContaining(['Введіть email.', 'Введіть пароль.']));
  });

  it('should not call the server while the form is invalid', async () => {
    const { auth, submit } = setup();

    await submit();

    expect(auth.signInWithEmailAndPassword).not.toHaveBeenCalled();
  });

  it('should sign in with the trimmed email', async () => {
    const { auth, fill, submit } = setup();
    fill();

    await submit();

    expect(auth.signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth.auth,
      'admin@example.com',
      'secret',
    );
  });

  it('should open the dashboard after a successful login', async () => {
    const { navigate, fill, submit } = setup();
    fill();

    await submit();

    expect(navigate).toHaveBeenCalledWith('/admin');
  });

  it('should show a translated error for a wrong password', async () => {
    const { auth, fill, submit, texts } = setup();
    auth.signInWithEmailAndPassword.mockRejectedValue({ code: 'auth/invalid-credential' });
    fill();

    await submit();

    expect(texts('[role=alert]')).toEqual(['Неправильний email або пароль.']);
  });

  it('should stay on the login page after a failed login', async () => {
    const { auth, navigate, fill, submit } = setup();
    auth.signInWithEmailAndPassword.mockRejectedValue({ code: 'auth/invalid-credential' });
    fill();

    await submit();

    expect(navigate).not.toHaveBeenCalled();
  });

  it('should enable the submit button again after a failed login', async () => {
    const { auth, el, fill, submit } = setup();
    auth.signInWithEmailAndPassword.mockRejectedValue(new Error('offline'));
    fill();

    await submit();

    expect((el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(false);
  });
});
