import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { fakeAuth } from '../../testing/fake-auth.fake';
import { fakeDb } from '../../testing/fake-db.fake';
import { firebaseProviders } from '../../testing/firebase-providers.fake';
import { DialogService } from '../services/dialog.service';
import { adminGuard } from './admin.guard';

function setup({ signedIn = false, enabled = true } = {}) {
  const db = fakeDb();
  const auth = fakeAuth(signedIn);
  TestBed.configureTestingModule({ providers: firebaseProviders(db, auth, enabled) });
  const run = () =>
    TestBed.runInInjectionContext(() =>
      adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as Promise<boolean | UrlTree>;
  return { db, auth, run, router: TestBed.inject(Router), dialog: TestBed.inject(DialogService) };
}

describe('adminGuard', () => {
  it('should let everyone in when Firebase is not configured', async () => {
    const { run, db } = setup({ enabled: false });

    const result = await run();

    expect(result).toBe(true);
    expect(db.getDoc).not.toHaveBeenCalled();
  });

  it('should let a signed-in admin in', async () => {
    const { run } = setup({ signedIn: true });

    const result = await run();

    expect(result).toBe(true);
  });

  it('should redirect a visitor to the login page', async () => {
    const { run, router } = setup();

    const result = await run();

    expect(router.serializeUrl(result as UrlTree)).toBe('/admin/login');
  });

  it('should redirect a signed-in user who is not an admin', async () => {
    const { run, router, db } = setup({ signedIn: true });
    db.getDoc.mockResolvedValue({ exists: () => false });

    const result = await run();

    expect(router.serializeUrl(result as UrlTree)).toBe('/admin/login');
  });

  it('should show why access could not be checked and redirect to login', async () => {
    const { run, db, dialog } = setup({ signedIn: true });
    db.getDoc.mockRejectedValue(new Error('server is down'));

    await run();

    expect(dialog.data()).toEqual({
      title: 'Не вдалося перевірити доступ',
      message: 'server is down',
    });
  });
});
