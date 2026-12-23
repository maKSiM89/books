import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ADMIN_TEST_BOOKS } from '../../../constants/admin-test-books.const';
import { STATUS } from '../../../enum/book-status.enum';
import { Book } from '../../../interfaces/book';
import { click, submitForm, type } from '../../../testing/dom';
import { fakeDb } from '../../../testing/fake-db.fake';
import { fakeImaging } from '../../../testing/fake-imaging.mock';
import { firebaseProviders } from '../../../testing/firebase-providers.fake';
import { DialogService } from '../../services/dialog.service';
import { BookForm } from './book-form';

const TITLE = 'input[type=text]';
const PRICE = 'input[inputmode=decimal]';

function setup(book?: Book) {
  const db = fakeDb();
  TestBed.configureTestingModule({
    providers: [...firebaseProviders(db), provideHttpClientTesting()],
  });
  const fixture: ComponentFixture<BookForm> = TestBed.createComponent(BookForm);
  if (book) fixture.componentRef.setInput('book', book);
  const closed = vi.fn();
  fixture.componentInstance.closed.subscribe(closed);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
  };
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
  const texts = (selector: string) =>
    [...el.querySelectorAll(selector)].map((n) => n.textContent!.trim());
  const value = (selector: string) => (el.querySelector(selector) as HTMLInputElement).value;
  const photoCount = () => el.querySelectorAll('figure').length;
  return {
    db,
    el,
    closed,
    settle,
    submit,
    addPhotos,
    texts,
    value,
    photoCount,
    dialog: TestBed.inject(DialogService),
  };
}

describe('BookForm', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should show an empty form for a new book', () => {
    const { el, value } = setup();

    expect(el.querySelector('h1')!.textContent).toBe('Нова книга');
    expect(value(TITLE)).toBe('');
    expect(value('select')).toBe('sell');
  });

  it('should prefill the form when editing a book', () => {
    const { el, value } = setup(ADMIN_TEST_BOOKS[1]);

    expect(el.querySelector('h1')!.textContent).toBe('Редагувати книгу');
    expect(value(TITLE)).toBe('Друга');
    expect(value(PRICE)).toBe('200');
  });

  it('should preselect the current status when editing', async () => {
    const { value, settle } = setup({ ...ADMIN_TEST_BOOKS[0], status: STATUS.PENDING });
    await settle();

    expect(value('select')).toBe('progress');
  });

  it('should show required field errors and keep the entered data', async () => {
    fakeImaging();
    const { el, submit, texts, value } = setup();
    type(el, TITLE, 'Нова');
    type(el, 'select', '');

    await submit();

    expect(texts('.error')).toEqual(
      expect.arrayContaining([
        'Введіть ціну — число, більше за нуль.',
        'Оберіть статус.',
        'Додайте хоча б одне фото.',
      ]),
    );
    expect(value(TITLE)).toBe('Нова');
  });

  it('should not save while a required field is missing', async () => {
    const { el, db, submit } = setup();
    type(el, TITLE, 'Нова');

    await submit();

    expect(db.addDoc).not.toHaveBeenCalled();
  });

  it('should reject a blank title and a fractional number of pages', async () => {
    const { el, submit, texts } = setup();
    type(el, TITLE, '  ');
    type(el, 'input[inputmode=numeric]', '1.5');

    await submit();

    expect(texts('.error')).toEqual(
      expect.arrayContaining(['Введіть назву книги.', 'Кількість сторінок — ціле число.']),
    );
  });

  it('should create a book, notify the admin and ask to close', async () => {
    fakeImaging();
    vi.spyOn(Date, 'now').mockReturnValue(9);
    const { el, db, addPhotos, submit, closed, dialog } = setup();
    type(el, TITLE, 'Нова');
    type(el, PRICE, '50,5');
    await addPhotos('a.jpg');

    await submit();

    expect(db.addDoc).toHaveBeenCalledExactlyOnceWith('books', {
      title: 'Нова',
      price: 50.5,
      status: 'sell',
      photos: ['data:image/jpeg;base64,AAA'],
      createdAt: 9,
    });
    expect(dialog.data()).toEqual({ title: 'Книгу додано', message: '«Нова»' });
    expect(closed).toHaveBeenCalledOnce();
  });

  it('should update an existing book and announce the saved changes', async () => {
    const { el, db, submit, closed, dialog } = setup(ADMIN_TEST_BOOKS[1]);
    type(el, TITLE, 'Оновлена');
    type(el, 'select', 'sold');

    await submit();

    expect(db.setDoc).toHaveBeenCalledExactlyOnceWith('books/b', {
      title: 'Оновлена',
      price: 200,
      status: 'sold',
      photos: ['p2'],
      createdAt: 2,
      author: 'Автор',
      date: 2020,
      pages: 10,
    });
    expect(dialog.data()?.title).toBe('Зміни збережено');
    expect(closed).toHaveBeenCalledOnce();
  });

  it('should show the server reason and stay open when saving fails', async () => {
    const { el, db, submit, closed, dialog, value } = setup(ADMIN_TEST_BOOKS[1]);
    db.setDoc.mockRejectedValueOnce({ message: 'Quota exceeded', code: 'resource-exhausted' });

    await submit();

    expect(dialog.data()).toEqual({
      title: 'Не вдалося зберегти книгу',
      message: 'Quota exceeded (resource-exhausted)',
    });
    expect(closed).not.toHaveBeenCalled();
    expect(value(TITLE)).toBe('Друга');
    expect((el.querySelector('button[type=submit]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('should allow a retry after a failed save', async () => {
    const { db, submit } = setup(ADMIN_TEST_BOOKS[1]);
    db.setDoc.mockRejectedValueOnce(new Error('offline'));
    await submit();

    await submit();

    expect(db.setDoc).toHaveBeenCalledTimes(2);
  });

  it('should ask to close when the form is cancelled', () => {
    const { el, db, closed } = setup(ADMIN_TEST_BOOKS[1]);

    click(el, '.cancel');

    expect(closed).toHaveBeenCalledOnce();
    expect(db.setDoc).not.toHaveBeenCalled();
  });

  it('should add resized photos to the preview', async () => {
    fakeImaging();
    const { addPhotos, photoCount } = setup();

    await addPhotos('a.jpg', 'b.jpg');

    expect(photoCount()).toBe(2);
  });

  it('should report an unreadable photo and keep the readable ones', async () => {
    const { createImageBitmap } = fakeImaging();
    const { addPhotos, photoCount, texts } = setup();
    createImageBitmap.mockRejectedValueOnce(new Error('bad'));

    await addPhotos('bad.heic', 'ok.jpg');

    expect(texts('[role=alert]')[0]).toContain('bad.heic');
    expect(photoCount()).toBe(1);
  });

  it('should accept no more than six photos', async () => {
    fakeImaging();
    const { addPhotos, photoCount, texts } = setup();

    await addPhotos('1', '2', '3', '4', '5', '6', '7');

    expect(photoCount()).toBe(6);
    expect(texts('[role=alert]')[0]).toContain('не більше 6');
  });

  it('should refuse photos that would not fit into a document', async () => {
    fakeImaging(10, 10).toDataURL.mockReturnValue('x'.repeat(500_000));
    const { addPhotos, photoCount, texts } = setup();

    await addPhotos('1', '2');

    expect(photoCount()).toBe(1);
    expect(texts('[role=alert]')[0]).toContain('забагато місця');
  });

  it('should remove a photo and clear the photo error', async () => {
    fakeImaging();
    const { el, addPhotos, photoCount, texts, settle } = setup();
    await addPhotos('1', '2', '3', '4', '5', '6', '7');

    click(el, '.remove');
    await settle();

    expect(photoCount()).toBe(5);
    expect(texts('[role=alert]')[0]).toBe('');
  });
});
