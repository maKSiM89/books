import { TestBed } from '@angular/core/testing';
import { ADMIN_USER } from '../../constants/admin-user.const';
import { fakeAuth } from '../../testing/fake-auth.fake';
import { fakeDb } from '../../testing/fake-db.fake';
import { firebaseProviders } from '../../testing/firebase-providers.fake';
import { AuthService, loginError } from './auth.service';

function setup(signedIn = false) {
  const db = fakeDb();
  const auth = fakeAuth(signedIn);
  TestBed.configureTestingModule({ providers: firebaseProviders(db, auth) });
  return { db, auth, service: TestBed.inject(AuthService) };
}

describe('AuthService', () => {
  it('should sign in with the given credentials', async () => {
    const { auth, service } = setup();

    await service.login('a@b.c', 'secret');

    expect(auth.signInWithEmailAndPassword).toHaveBeenCalledWith(auth.auth, 'a@b.c', 'secret');
  });

  it('should check the admins document of the signed-in user and expose the email', async () => {
    const { db, service } = setup();

    await service.login('a@b.c', 'secret');

    expect(db.getDoc).toHaveBeenCalledWith(`admins/${ADMIN_USER.uid}`);
    expect(service.email()).toBe(ADMIN_USER.email);
  });

  it('should sign out and reject a user without the admin document', async () => {
    const { db, auth, service } = setup();
    db.getDoc.mockResolvedValue({ exists: () => false });

    const login = service.login('a@b.c', 'x');

    await expect(login).rejects.toThrow('не є адміністратором');
    expect(auth.signOut).toHaveBeenCalledWith(auth.auth);
    expect(service.email()).toBe('');
  });

  it('should sign out and rethrow when the admin check fails', async () => {
    const { db, auth, service } = setup(true);
    db.getDoc.mockRejectedValue(new Error('offline'));

    const restore = service.restore();

    await expect(restore).rejects.toThrow('offline');
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('should report false when there is no saved session', async () => {
    const { auth, service } = setup();

    const restored = await service.restore();

    expect(restored).toBe(false);
    expect(auth.auth.authStateReady).toHaveBeenCalled();
  });

  it('should restore a saved admin session', async () => {
    const { service } = setup(true);

    const restored = await service.restore();

    expect(restored).toBe(true);
    expect(service.email()).toBe(ADMIN_USER.email);
  });

  it('should use an empty email for a user without one', async () => {
    const { auth, service } = setup();
    auth.auth.currentUser = { uid: 'u2', email: null };

    await service.restore();

    expect(service.email()).toBe('');
  });

  it('should sign out and clear the email on logout', async () => {
    const { auth, service } = setup(true);
    await service.restore();

    await service.logout();

    expect(auth.signOut).toHaveBeenCalledWith(auth.auth);
    expect(service.email()).toBe('');
  });

  it('should translate a wrong-credentials error code', () => {
    const message = loginError({ code: 'auth/invalid-credential' });

    expect(message).toBe('Неправильний email або пароль.');
  });

  it('should translate the too-many-attempts error code', () => {
    const message = loginError({ code: 'auth/too-many-requests' });

    expect(message).toContain('Забагато');
  });

  it('should pass an unknown error through its message', () => {
    const message = loginError(new Error('other'));

    expect(message).toBe('other');
  });

  it('should stringify a null error', () => {
    const message = loginError(null);

    expect(message).toBe('null');
  });
});
