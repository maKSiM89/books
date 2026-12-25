import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fakeDb } from '../testing/fake-db.fake';
import { firebaseProviders } from '../testing/firebase-providers.fake';
import { BooksService } from './books.service';
import { STATUS } from '../enum/book-status.enum';

const settle = () => TestBed.inject(ApplicationRef).whenStable();

describe('BooksService', () => {
  it('reads Firestore books ordered by creation time when configured', async () => {
    const db = fakeDb([{ id: 'a', title: 'А', price: 1 }]);
    TestBed.configureTestingModule({ providers: firebaseProviders(db) });
    const service = TestBed.inject(BooksService);
    await settle();

    expect(db.collection).toHaveBeenCalledWith('DB', 'books');
    expect(db.orderBy).toHaveBeenCalledWith('createdAt', 'asc');
    expect(db.getDocs).toHaveBeenCalledWith({ ref: 'books', order: 'createdAt asc' });
    expect(service.books()).toEqual([{ id: 'a', title: 'А', price: 1 }]);
    expect(service.error()).toBe(false);
  });

  it('reports a Firestore read error', async () => {
    const db = fakeDb();
    db.getDocs.mockRejectedValue(new Error('denied'));
    TestBed.configureTestingModule({ providers: firebaseProviders(db) });
    const service = TestBed.inject(BooksService);
    await settle();

    expect(service.error()).toBe(true);
    expect(service.books()).toEqual([]);
  });

  it('keeps reading data/books.json while Firebase is not configured', async () => {
    const db = fakeDb();
    TestBed.configureTestingModule({
      providers: [...firebaseProviders(db, undefined, false), provideHttpClientTesting()],
    });
    const service = TestBed.inject(BooksService);
    TestBed.tick();
    const request = TestBed.inject(HttpTestingController).expectOne('data/books.json');
    expect(request.request.cache).toBe('no-store');
    request.flush({});
    await settle();

    expect(service.books()).toEqual([]);
    expect(db.getDocs).not.toHaveBeenCalled();
  });

  it('reserves a book by writing only its status and updates the list', async () => {
    const db = fakeDb([{ id: 'a', title: 'А', price: 1, status: STATUS.SALE }]);
    TestBed.configureTestingModule({ providers: firebaseProviders(db) });
    const service = TestBed.inject(BooksService);
    await settle();

    await service.reserve(service.books()[0]);

    expect(db.updateDoc).toHaveBeenCalledWith('books/a', { status: STATUS.PENDING });
    expect(service.books()[0].status).toBe(STATUS.PENDING);
  });

  it('does not reserve anything while Firebase is not configured', async () => {
    const db = fakeDb();
    TestBed.configureTestingModule({
      providers: [...firebaseProviders(db, undefined, false), provideHttpClientTesting()],
    });

    await TestBed.inject(BooksService).reserve({ id: 'a', title: 'А', price: 1 });

    expect(db.updateDoc).not.toHaveBeenCalled();
  });
});
