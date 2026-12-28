import { TestBed } from '@angular/core/testing';
import { click, polyfillDialog } from '../../testing/dom';
import { fakeDb } from '../../testing/fake-db.fake';
import { firebaseProviders } from '../../testing/firebase-providers.fake';
import { Shop } from './shop';
import { STATUS } from '../../enum/book-status.enum';

describe('Shop', () => {
  it('reloads the books every time the shop is opened', async () => {
    const db = fakeDb();
    TestBed.configureTestingModule({ providers: firebaseProviders(db) });
    for (let visit = 0; visit < 2; visit++) {
      const fixture = TestBed.createComponent(Shop);
      await fixture.whenStable();
      fixture.destroy();
    }
    expect(db.getDocs).toHaveBeenCalledTimes(2);
  });

  it('shows Firestore books and opens the order dialog for the chosen one', async () => {
    polyfillDialog();
    TestBed.configureTestingModule({
      providers: firebaseProviders(
        fakeDb([{ id: '1', title: 'Кобзар', price: 100, status: STATUS.SALE }]),
      ),
    });
    const fixture = TestBed.createComponent(Shop);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    click(el, '.card__foot button');
    await fixture.whenStable();
    expect(el.querySelector('.modal__book')!.textContent).toContain('«Кобзар» — 100 грн');
  });
});
