import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fakeDb } from '../testing/fake-db.fake';
import { firebaseProviders } from '../testing/firebase-providers.fake';
import { polyfillDialog } from '../testing/dom';
import { Admin } from './admin';

function render(enabled: boolean) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), ...firebaseProviders(fakeDb(), undefined, enabled)],
  });
  const fixture = TestBed.createComponent(Admin);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Admin', () => {
  beforeAll(polyfillDialog);

  it('should render the child routes and the dialog when Firebase is configured', () => {
    const el = render(true);

    expect(el.querySelector('router-outlet')).not.toBeNull();
    expect(el.querySelector('app-admin-dialog')).not.toBeNull();
  });

  it('should explain that Firebase is not configured otherwise', () => {
    const el = render(false);

    expect(el.textContent).toContain('Firebase не налаштовано');
    expect(el.querySelector('router-outlet')).toBeNull();
  });

  it('should link back to the shop when Firebase is not configured', () => {
    const el = render(false);

    expect(el.querySelector('a')!.getAttribute('href')).toBe('/');
  });
});
