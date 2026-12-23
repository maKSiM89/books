import { TestBed } from '@angular/core/testing';
import { polyfillDialog } from '../../testing/dom';
import { BuyDialog } from './buy-dialog';

describe('BuyDialog', () => {
  it('shows a validation error and does not send when the phone is invalid', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const fixture = TestBed.createComponent(BuyDialog);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    polyfillDialog();
    fixture.componentInstance.open({ title: 'Книга', price: 100 });
    const set = (id: string, v: string) => {
      const i = el.querySelector('#' + id) as HTMLInputElement;
      i.value = v;
      i.dispatchEvent(new Event('input'));
    };
    set('name', 'Іван');
    set('phone', '123');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('.error')!.textContent).toContain('+380');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
