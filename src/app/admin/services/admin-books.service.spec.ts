import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { STATUS } from '../../enum/book-status.enum';
import { Book } from '../../interfaces/book';
import { fakeDb } from '../../testing/fake-db.fake';
import { firebaseProviders } from '../../testing/firebase-providers.fake';
import { AdminBooksService } from './admin-books.service';

const OLD: Book = {
  id: 'a',
  title: 'Стара',
  price: 1,
  status: STATUS.SALE,
  photos: ['p'],
  createdAt: 5,
};

function setup(books: Book[] = []) {
  const db = fakeDb(books);
  TestBed.configureTestingModule({
    providers: [...firebaseProviders(db), provideHttpClientTesting()],
  });
  return {
    db,
    service: TestBed.inject(AdminBooksService),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('AdminBooksService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should start in the loading state', () => {
    const { service } = setup();

    expect(service.status()).toBe('loading');
  });

  it('should load books and become ready', async () => {
    const { service } = setup([OLD]);

    await service.load();

    expect(service.books()).toEqual([OLD]);
    expect(service.status()).toBe('ready');
  });

  it('should switch to the error state and rethrow when loading fails', async () => {
    const { db, service } = setup();
    db.getDocs.mockRejectedValue(new Error('denied'));

    const load = service.load();

    await expect(load).rejects.toThrow('denied');
    expect(service.status()).toBe('error');
  });

  it('should create a book with addDoc and append it to the list', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(42);
    const { db, service } = setup();

    await service.save({ title: 'Нова', price: '10', photos: ['p'] });

    const data = { title: 'Нова', price: 10, status: 'sell', photos: ['p'], createdAt: 42 };
    expect(db.addDoc).toHaveBeenCalledExactlyOnceWith('books', data);
    expect(service.books()).toEqual([{ ...data, id: 'new-id' }]);
  });

  it('should overwrite an existing book with setDoc and keep its createdAt', async () => {
    const other = { ...OLD, id: 'b' };
    const { db, service } = setup([OLD, other]);
    await service.load();

    await service.save({ ...OLD, title: 'Інша' });

    const { id, ...data } = { ...OLD, title: 'Інша' };
    expect(db.setDoc).toHaveBeenCalledExactlyOnceWith('books/a', data);
    expect(service.books()).toEqual([{ ...data, id }, other]);
  });

  it('should delete a book with deleteDoc and drop it from the list', async () => {
    const { db, service } = setup([OLD]);
    await service.load();

    await service.remove('a');

    expect(db.deleteDoc).toHaveBeenCalledExactlyOnceWith('books/a');
    expect(service.books()).toEqual([]);
  });

  it('should import books.json into an empty collection in one batch', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(100);
    const { db, service, http } = setup();

    const done = service.importBooks();
    await new Promise((r) => setTimeout(r));
    http.expectOne('data/books.json').flush({
      books: [
        { title: 'Перша', price: 1, photos: ['assets/1.jpg'] },
        { title: 'Друга', price: 2, photos: ['assets/2.jpg'] },
      ],
    });
    await done;

    expect(db.batch.set.mock.calls).toEqual([
      [
        'books/auto',
        { title: 'Перша', price: 1, status: 'sell', photos: ['assets/1.jpg'], createdAt: 100 },
      ],
      [
        'books/auto',
        { title: 'Друга', price: 2, status: 'sell', photos: ['assets/2.jpg'], createdAt: 101 },
      ],
    ]);
  });

  it('should commit the import once and reload the list afterwards', async () => {
    const { db, service, http } = setup();

    const done = service.importBooks();
    await new Promise((r) => setTimeout(r));
    http.expectOne('data/books.json').flush({ books: [] });
    await done;

    expect(db.batch.commit).toHaveBeenCalledOnce();
    expect(db.getDocs).toHaveBeenCalledTimes(2);
  });

  it('should not import when books already exist', async () => {
    const { db, service, http } = setup([OLD]);

    await service.importBooks();

    http.expectNone('data/books.json');
    expect(db.writeBatch).not.toHaveBeenCalled();
  });
});
