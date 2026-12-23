import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { Book } from '../interfaces/book';
import { click, fakeImaging, polyfillDialog, submitForm, type } from '../testing/dom';
import { fakeAuth, fakeDb, firebaseProviders } from '../testing/fake-firebase';

const BOOKS: Book[] = [
  { id: 'a', title: 'Перша', price: 100, status: BookStatus.Sell, photos: ['p1'], createdAt: 1 },
  {
    id: 'b',
    title: 'Друга',
    price: 200,
    photos: ['p2'],
    createdAt: 2,
    author: 'Автор',
    date: 2020,
    pages: 10,
  },
];

const TITLE = 'app-book-form input[type=text]';
const PRICE = 'input[inputmode=decimal]';

async function open(
  url = '/admin',
  { db = fakeDb(BOOKS), auth = fakeAuth(true), enabled = true } = {},
) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideHttpClientTesting(),
      ...firebaseProviders(db, auth, enabled),
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const el = harness.routeNativeElement!;
  const settle = async () => {
    await new Promise((r) => setTimeout(r));
    harness.detectChanges();
  };
  await settle();
  const all = (selector: string) =>
    [...el.querySelectorAll(selector)].map((n) => n.textContent!.trim());
  const press = async (selector: string) => {
    click(el, selector);
    await settle();
  };
  const dialog = () => el.querySelector('dialog')!.textContent!;
  const submit = async () => {
    submitForm(el);
    await settle();
  };

  const addPhotos = async (...names: string[]) => {
    const input = el.querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: names.map((n) => new File([''], n)),
    });
    input.dispatchEvent(new Event('change'));
    await settle();
  };
  const value = (selector: string) => (el.querySelector(selector) as HTMLInputElement).value;
  return {
    db,
    auth,
    el,
    settle,
    all,
    press,
    dialog,
    submit,
    addPhotos,
    value,
    url: () => TestBed.inject(Router).url,
  };
}

beforeAll(polyfillDialog);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('admin access', () => {
  it('explains that Firebase is not configured', async () => {
    const { el, db } = await open('/admin', { enabled: false });
    expect(el.textContent).toContain('Firebase не налаштовано');
    expect(db.getDocs).not.toHaveBeenCalled();
  });

  it('redirects a visitor to the login page', async () => {
    const { url, db } = await open('/admin', { auth: fakeAuth() });
    expect(url()).toBe('/admin/login');
    expect(db.getDocs).not.toHaveBeenCalled();
  });

  it('keeps out a signed-in user who is not an admin', async () => {
    const db = fakeDb(BOOKS);
    db.getDoc.mockResolvedValue({ exists: () => false });
    const page = await open('/admin', { db });
    expect(page.url()).toBe('/admin/login');
    expect(page.auth.signOut).toHaveBeenCalled();
    expect(db.getDocs).not.toHaveBeenCalled();
  });

  it('shows why access could not be checked', async () => {
    const db = fakeDb();
    db.getDoc.mockRejectedValue(new Error('server is down'));
    const page = await open('/admin', { db });
    expect(page.url()).toBe('/admin/login');
    expect(page.dialog()).toContain('server is down');
    expect(page.el.querySelector('dialog')!.open).toBe(true);
  });

  it('redirects unknown addresses', async () => {
    const { url } = await open('/admin/nothing');
    expect(url()).toBe('/admin');
  });
});

describe('admin login', () => {
  const fill = (el: Element) => {
    type(el, 'input[type=email]', ' admin@example.com ');
    type(el, 'input[type=password]', 'secret');
  };

  it('requires email and password', async () => {
    const page = await open('/admin/login', { auth: fakeAuth() });
    await page.submit();
    expect(page.all('.error')).toEqual(
      expect.arrayContaining(['Введіть email.', 'Введіть пароль.']),
    );
    expect(page.auth.signInWithEmailAndPassword).not.toHaveBeenCalled();
  });

  it('shows an error for a wrong password and does not let the user in', async () => {
    const page = await open('/admin/login', { auth: fakeAuth() });
    page.auth.signInWithEmailAndPassword.mockRejectedValue({ code: 'auth/invalid-credential' });
    fill(page.el);
    await page.submit();
    expect(page.all('[role=alert]')).toEqual(['Неправильний email або пароль.']);
    expect(page.url()).toBe('/admin/login');
    expect(page.db.getDocs).not.toHaveBeenCalled();
  });

  it('opens the dashboard after a successful login', async () => {
    const auth = fakeAuth();
    auth.signInWithEmailAndPassword.mockImplementation(async () => {
      const user = { uid: 'u1', email: 'admin@example.com' };
      auth.auth.currentUser = user;
      return { user };
    });
    const page = await open('/admin/login', { auth });
    fill(page.el);
    await page.submit();
    await page.settle();
    expect(auth.signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth.auth,
      'admin@example.com',
      'secret',
    );
    expect(page.url()).toBe('/admin');
    expect(page.db.getDocs).toHaveBeenCalled();
  });
});

describe('admin dashboard', () => {
  it('lists every book, newest first', async () => {
    const { all, el } = await open();
    expect(all('li b')).toEqual(['Друга', 'Перша']);
    expect(el.textContent).toContain('200 грн · Продаж');
    expect(el.textContent).toContain('admin@example.com');
    expect(el.querySelector('.import')).toBeNull();
  });

  it('shows required field errors, keeps the data and allows a retry', async () => {
    fakeImaging();
    const page = await open();
    await page.press('.add');
    type(page.el, TITLE, 'Нова');
    type(page.el, 'select', '');
    await page.submit();
    expect(page.all('.error')).toEqual(
      expect.arrayContaining([
        'Введіть ціну — число, більше за нуль.',
        'Оберіть статус.',
        'Додайте хоча б одне фото.',
      ]),
    );
    expect(page.value(TITLE)).toBe('Нова');

    type(page.el, PRICE, '50');
    type(page.el, 'select', 'sell');
    await page.submit();
    expect(page.db.addDoc).not.toHaveBeenCalled();

    await page.addPhotos('a.jpg');
    await page.submit();
    expect(page.db.addDoc).toHaveBeenCalledOnce();
  });

  it('validates the title and the number of pages', async () => {
    const page = await open();
    await page.press('.add');
    type(page.el, TITLE, '  ');
    type(page.el, 'input[inputmode=numeric]', '1.5');
    await page.submit();
    expect(page.all('.error')).toEqual(
      expect.arrayContaining(['Введіть назву книги.', 'Кількість сторінок — ціле число.']),
    );
  });

  it('creates a book, shows a popup and adds it to the list', async () => {
    fakeImaging();
    vi.spyOn(Date, 'now').mockReturnValue(9);
    const page = await open();
    await page.press('.add');
    type(page.el, TITLE, 'Нова');
    type(page.el, PRICE, '50,5');
    await page.addPhotos('a.jpg');
    await page.submit();
    expect(page.db.addDoc).toHaveBeenCalledExactlyOnceWith('books', {
      title: 'Нова',
      price: 50.5,
      status: 'sell',
      photos: ['data:image/jpeg;base64,AAA'],
      createdAt: 9,
    });
    expect(page.dialog()).toContain('Книгу додано');
    expect(page.all('li b')).toEqual(['Нова', 'Друга', 'Перша']);
    await page.press('dialog button');
    expect(page.el.querySelector('dialog')!.open).toBe(false);
  });

  it('updates a book, shows a popup and refreshes the list', async () => {
    const page = await open();
    await page.press('.edit');
    expect(page.value(TITLE)).toBe('Друга');
    type(page.el, TITLE, 'Оновлена');
    type(page.el, 'select', 'sold');
    await page.submit();
    expect(page.db.setDoc).toHaveBeenCalledExactlyOnceWith('books/b', {
      title: 'Оновлена',
      price: 200,
      status: 'sold',
      photos: ['p2'],
      createdAt: 2,
      author: 'Автор',
      date: 2020,
      pages: 10,
    });
    expect(page.dialog()).toContain('Зміни збережено');
    expect(page.all('li b')).toEqual(['Оновлена', 'Перша']);
  });

  it.each([
    ['create', '.add', 'addDoc'],
    ['update', '.edit', 'setDoc'],
  ] as const)(
    'shows the server reason when %s fails and lets the admin retry',
    async (_, button, method) => {
      fakeImaging();
      const page = await open();
      page.db[method].mockRejectedValueOnce({
        message: 'Quota exceeded',
        code: 'resource-exhausted',
      });
      await page.press(button);
      type(page.el, TITLE, 'Назва');
      type(page.el, PRICE, '5');
      await page.addPhotos('a.jpg');
      await page.submit();
      expect(page.dialog()).toContain('Quota exceeded (resource-exhausted)');
      expect(page.value(TITLE)).toBe('Назва');
      await page.press('dialog button');
      await page.submit();
      expect(page.db[method]).toHaveBeenCalledTimes(2);
      expect(page.all('li b')).toContain('Назва');
    },
  );

  it('preselects the current status when editing', async () => {
    const page = await open('/admin', { db: fakeDb([{ ...BOOKS[0], status: 'progress' }]) });
    await page.press('.edit');
    expect(page.value('select')).toBe('progress');
  });

  it('cancels editing without saving', async () => {
    const page = await open();
    await page.press('.edit');
    await page.press('.cancel');
    expect(page.all('li b')).toEqual(['Друга', 'Перша']);
    expect(page.db.setDoc).not.toHaveBeenCalled();
  });

  it('limits photos, reports unreadable files and removes photos', async () => {
    const { createImageBitmap } = fakeImaging();
    const page = await open();
    await page.press('.add');
    createImageBitmap.mockRejectedValueOnce(new Error('bad'));
    await page.addPhotos('bad.heic', 'ok.jpg');
    expect(page.all('[role=alert]')[0]).toContain('bad.heic');
    expect(page.el.querySelectorAll('figure').length).toBe(1);

    await page.addPhotos('2', '3', '4', '5', '6', '7');
    expect(page.el.querySelectorAll('figure').length).toBe(6);
    expect(page.all('[role=alert]')[0]).toContain('не більше 6');

    await page.press('.remove');
    expect(page.el.querySelectorAll('figure').length).toBe(5);
    expect(page.all('[role=alert]')[0]).toBe('');
  });

  it('refuses photos that would not fit into a document', async () => {
    fakeImaging(10, 10).toDataURL.mockReturnValue('x'.repeat(500_000));
    const page = await open();
    await page.press('.add');
    await page.addPhotos('1', '2');
    expect(page.el.querySelectorAll('figure').length).toBe(1);
    expect(page.all('[role=alert]')[0]).toContain('забагато місця');
  });

  it('deletes a book only after confirmation', async () => {
    const page = await open();
    await page.press('.delete');
    expect(page.dialog()).toContain('«Друга» буде видалено');
    await page.press('dialog .btn--line');
    expect(page.db.deleteDoc).not.toHaveBeenCalled();

    await page.press('.delete');
    page.el.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await page.settle();
    expect(page.db.deleteDoc).not.toHaveBeenCalled();

    await page.press('.delete');
    await page.press('dialog .btn--danger');
    expect(page.db.deleteDoc).toHaveBeenCalledExactlyOnceWith('books/b');
    expect(page.dialog()).toContain('Книгу видалено');
    expect(page.all('li b')).toEqual(['Перша']);
  });

  it('shows the server reason when delete fails and lets the admin retry', async () => {
    const page = await open();
    page.db.deleteDoc.mockRejectedValueOnce(new Error('not allowed'));
    await page.press('.delete');
    await page.press('dialog .btn--danger');
    expect(page.dialog()).toContain('not allowed');
    expect(page.all('li b')).toEqual(['Друга', 'Перша']);
    await page.press('dialog button');
    await page.press('.delete');
    await page.press('dialog .btn--danger');
    expect(page.all('li b')).toEqual(['Перша']);
  });

  it('shows the server reason when reading fails and lets the admin retry', async () => {
    const db = fakeDb(BOOKS);
    db.getDocs.mockRejectedValueOnce(new Error('unavailable'));
    const page = await open('/admin', { db });
    expect(page.dialog()).toContain('unavailable');
    expect((page.el.querySelector('.add') as HTMLButtonElement).disabled).toBe(true);
    await page.press('dialog button');
    await page.press('.retry');
    expect(page.all('li b')).toEqual(['Друга', 'Перша']);
  });

  it('offers the import for an empty collection and reports its failure', async () => {
    const page = await open('/admin', { db: fakeDb() });
    page.db.getDocs.mockRejectedValueOnce(new Error('import broke'));
    await page.press('.import');
    expect(page.dialog()).toContain('import broke');
  });

  it('logs out', async () => {
    const page = await open();
    await page.press('.logout');
    expect(page.auth.signOut).toHaveBeenCalledWith(page.auth.auth);
    expect(page.url()).toBe('/admin/login');
  });

  it('shows why logout failed', async () => {
    const page = await open();
    page.auth.signOut.mockRejectedValue(new Error('no network'));
    await page.press('.logout');
    expect(page.dialog()).toContain('no network');
    expect(page.url()).toBe('/admin');
  });
});
