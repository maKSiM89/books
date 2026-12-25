import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Catalog } from './catalog';
import { Book } from '../../interfaces/book';
import { FIREBASE_ENABLED } from '../../services/firebase/tokens';
import { STATUS } from '../../enum/book-status.enum';

const BOOKS: Book[] = [
  { title: 'Бета', price: 200, status: STATUS.SALE },
  { title: 'Альфа', price: 100, status: STATUS.PENDING },
  { title: 'Гамма', price: 50, status: STATUS.SALE },
  { title: 'Продана', price: 10, status: STATUS.SOLD },
];

async function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: FIREBASE_ENABLED, useValue: false },
    ],
  });
  const fixture = TestBed.createComponent(Catalog);
  fixture.detectChanges();
  TestBed.inject(HttpTestingController)
    .expectOne((r) => r.url === 'data/books.json')
    .flush({ books: BOOKS });
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

const titles = (el: HTMLElement) =>
  [...el.querySelectorAll('.card__title')].map((n) => n.textContent?.trim());

describe('Catalog', () => {
  it('hides sold books and puts reserved ones last', async () => {
    const f = await setup();
    expect(titles(f.nativeElement)).toEqual(['Бета', 'Гамма', 'Альфа']);
  });

  it('sorts by price ascending, reserved still last', async () => {
    const f = await setup();
    const select = f.nativeElement.querySelector('select') as HTMLSelectElement;
    select.value = 'price-asc';
    select.dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(titles(f.nativeElement)).toEqual(['Гамма', 'Бета', 'Альфа']);
  });

  it('filters by title', async () => {
    const f = await setup();
    const input = f.nativeElement.querySelector('input[type=search]') as HTMLInputElement;
    input.value = 'гам';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(titles(f.nativeElement)).toEqual(['Гамма']);
  });
});
