import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ADMIN_TEST_BOOKS } from '../../../constants/admin-test-books.const';
import { click } from '../../../testing/dom';
import { fakeAuth } from '../../../testing/fake-auth.fake';
import { fakeDb } from '../../../testing/fake-db.fake';
import { firebaseProviders } from '../../../testing/firebase-providers.fake';
import { AuthService } from '../../services/auth.service';
import { DialogService } from '../../services/dialog.service';
import { Dashboard } from './dashboard';

async function setup(db = fakeDb(ADMIN_TEST_BOOKS)) {
  const auth = fakeAuth(true);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClientTesting(), ...firebaseProviders(db, auth)],
  });
  const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  const fixture = TestBed.createComponent(Dashboard);
  const el = fixture.nativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
  };
  fixture.detectChanges();
  await settle();
  const press = async (selector: string) => {
    click(el, selector);
    await settle();
  };
  const titles = () => [...el.querySelectorAll('li b')].map((n) => n.textContent!.trim());
  return {
    db,
    auth,
    navigate,
    el,
    settle,
    press,
    titles,
    dialog: TestBed.inject(DialogService),
    authService: TestBed.inject(AuthService),
  };
}

describe('Dashboard', () => {
  it('should list every book, newest first', async () => {
    const { titles } = await setup();

    expect(titles()).toEqual(['Друга', 'Перша']);
  });

  it('should show the price and the status label of a book', async () => {
    const { el } = await setup();

    expect(el.textContent).toContain('200 грн · Продаж');
  });

  it('should show the email of the signed-in admin', async () => {
    const { el, authService } = await setup(fakeDb(ADMIN_TEST_BOOKS));
    await authService.restore();

    expect(authService.email()).toBe('admin@example.com');
    expect(el.querySelector('.who')).not.toBeNull();
  });

  it('should not offer the import while there are books', async () => {
    const { el } = await setup();

    expect(el.querySelector('.import')).toBeNull();
  });

  it('should offer the import for an empty collection', async () => {
    const { el } = await setup(fakeDb());

    expect(el.querySelector('.import')).not.toBeNull();
  });

  it('should show the server reason when the import fails', async () => {
    const { db, press, dialog } = await setup(fakeDb());
    db.getDocs.mockRejectedValueOnce(new Error('import broke'));

    await press('.import');

    expect(dialog.data()).toEqual({
      title: 'Не вдалося імпортувати книги',
      message: 'import broke',
    });
  });

  it('should show the server reason and disable adding when loading fails', async () => {
    const db = fakeDb(ADMIN_TEST_BOOKS);
    db.getDocs.mockRejectedValueOnce(new Error('unavailable'));

    const { el, dialog } = await setup(db);

    expect(dialog.data()?.message).toBe('unavailable');
    expect((el.querySelector('.add') as HTMLButtonElement).disabled).toBe(true);
  });

  it('should reload the list when retry is pressed', async () => {
    const db = fakeDb(ADMIN_TEST_BOOKS);
    db.getDocs.mockRejectedValueOnce(new Error('unavailable'));
    const { press, titles } = await setup(db);

    await press('.retry');

    expect(titles()).toEqual(['Друга', 'Перша']);
  });

  it('should open an empty book form when adding', async () => {
    const { el, press } = await setup();

    await press('.add');

    expect(el.querySelector('app-book-form h1')!.textContent).toBe('Нова книга');
  });

  it('should open the form of the chosen book when editing', async () => {
    const { el, press } = await setup();

    await press('.edit');

    expect(el.querySelector('app-book-form h1')!.textContent).toBe('Редагувати книгу');
  });

  it('should return to the list when editing is cancelled', async () => {
    const { press, titles, db } = await setup();
    await press('.edit');

    await press('.cancel');

    expect(titles()).toEqual(['Друга', 'Перша']);
    expect(db.setDoc).not.toHaveBeenCalled();
  });

  it('should ask for confirmation before deleting', async () => {
    const { press, dialog, db } = await setup();

    await press('.delete');

    expect(dialog.data()?.message).toBe('«Друга» буде видалено назавжди.');
    expect(db.deleteDoc).not.toHaveBeenCalled();
  });

  it('should keep the book when the deletion is declined', async () => {
    const { press, dialog, db, titles, settle } = await setup();
    await press('.delete');

    dialog.close(false);
    await settle();

    expect(db.deleteDoc).not.toHaveBeenCalled();
    expect(titles()).toEqual(['Друга', 'Перша']);
  });

  it('should delete the book and announce it once confirmed', async () => {
    const { press, dialog, db, titles, settle } = await setup();
    await press('.delete');

    dialog.close(true);
    await settle();

    expect(db.deleteDoc).toHaveBeenCalledExactlyOnceWith('books/b');
    expect(dialog.data()?.title).toBe('Книгу видалено');
    expect(titles()).toEqual(['Перша']);
  });

  it('should show the server reason when the deletion fails', async () => {
    const { press, dialog, db, titles, settle } = await setup();
    db.deleteDoc.mockRejectedValueOnce(new Error('not allowed'));
    await press('.delete');

    dialog.close(true);
    await settle();

    expect(dialog.data()).toEqual({
      title: 'Не вдалося видалити книгу',
      message: 'not allowed',
    });
    expect(titles()).toEqual(['Друга', 'Перша']);
  });

  it('should sign out and open the login page on logout', async () => {
    const { press, auth, navigate } = await setup();

    await press('.logout');

    expect(auth.signOut).toHaveBeenCalledWith(auth.auth);
    expect(navigate).toHaveBeenCalledWith('/admin/login');
  });

  it('should show why logout failed and stay on the page', async () => {
    const { press, auth, navigate, dialog } = await setup();
    auth.signOut.mockRejectedValue(new Error('no network'));

    await press('.logout');

    expect(dialog.data()).toEqual({ title: 'Не вдалося вийти', message: 'no network' });
    expect(navigate).not.toHaveBeenCalled();
  });
});
