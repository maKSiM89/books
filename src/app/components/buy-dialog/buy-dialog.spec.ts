import { TestBed } from '@angular/core/testing';
import { polyfillDialog, submitForm, type } from '../../testing/dom';
import { fakeDb } from '../../testing/fake-db.fake';
import { firebaseProviders } from '../../testing/firebase-providers.fake';
import { BuyDialog } from './buy-dialog';

function setup(phone = '+380501234567') {
  const db = fakeDb();
  TestBed.configureTestingModule({ providers: firebaseProviders(db) });
  const fixture = TestBed.createComponent(BuyDialog);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  polyfillDialog();
  fixture.componentInstance.open({ id: 'a', title: 'Книга', price: 100 });
  type(el, '#name', 'Іван');
  type(el, '#phone', phone);

  const send = async () => {
    submitForm(el);
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const error = () => el.querySelector('.error')!.textContent;
  return { db, send, error };
}

describe('BuyDialog', () => {
  const fetchSpy = vi.fn(async () => new Response());

  beforeEach(() => {
    fetchSpy.mockClear();
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('shows a validation error and does not send when the phone is invalid', async () => {
    const { db, send, error } = setup('123');
    await send();

    expect(error()).toContain('+380');
    expect(db.updateDoc).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reserves the book before sending the order', async () => {
    const { db, send } = setup();
    await send();

    expect(db.updateDoc).toHaveBeenCalledBefore(fetchSpy);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('does not send the order when the reservation is rejected', async () => {
    const { db, send, error } = setup();
    db.updateDoc.mockRejectedValue(new Error('permission-denied'));
    await send();

    expect(error()).toContain('Не вдалося забронювати');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('does not reserve twice when sending is retried', async () => {
    const { db, send, error } = setup();
    fetchSpy.mockRejectedValueOnce(new Error('offline'));
    await send();
    expect(error()).toContain('Не вдалося надіслати');

    await send();

    expect(db.updateDoc).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
