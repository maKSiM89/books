import { TestBed } from '@angular/core/testing';
import { ADMIN_USER, fakeAuth, fakeDb, firebaseProviders } from '../../testing/fake-firebase';
import { AuthService, loginError } from './auth.service';

function setup(signedIn = false) {
  const db = fakeDb();
  const auth = fakeAuth(signedIn);
  TestBed.configureTestingModule({ providers: firebaseProviders(db, auth) });
  return { db, auth, service: TestBed.inject(AuthService) };
}

describe('AuthService', () => {
  it('signs in and checks admins/{uid}', async () => {
    const { db, auth, service } = setup();
    await service.login('a@b.c', 'secret');
    expect(auth.signInWithEmailAndPassword).toHaveBeenCalledWith(auth.auth, 'a@b.c', 'secret');
    expect(db.doc).toHaveBeenCalledWith('DB', 'admins', ADMIN_USER.uid);
    expect(db.getDoc).toHaveBeenCalledWith('admins/u1');
    expect(service.email()).toBe(ADMIN_USER.email);
  });

  it('signs out a user without the admin document', async () => {
    const { db, auth, service } = setup();
    db.getDoc.mockResolvedValue({ exists: () => false });
    await expect(service.login('a@b.c', 'x')).rejects.toThrow('не є адміністратором');
    expect(auth.signOut).toHaveBeenCalledWith(auth.auth);
    expect(service.email()).toBe('');
  });

  it('signs out and rethrows when the admin check fails', async () => {
    const { db, auth, service } = setup(true);
    db.getDoc.mockRejectedValue(new Error('offline'));
    await expect(service.restore()).rejects.toThrow('offline');
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('restores only an existing session', async () => {
    const { auth, service } = setup();
    expect(await service.restore()).toBe(false);
    auth.auth.currentUser = { uid: 'u2', email: null };
    expect(await service.restore()).toBe(true);
    expect(auth.auth.authStateReady).toHaveBeenCalled();
    expect(service.email()).toBe('');
  });

  it('translates known login errors and passes others through', () => {
    expect(loginError({ code: 'auth/invalid-credential' })).toBe('Неправильний email або пароль.');
    expect(loginError({ code: 'auth/too-many-requests' })).toContain('Забагато');
    expect(loginError(new Error('other'))).toBe('other');
    expect(loginError(null)).toBe('null');
  });
});
