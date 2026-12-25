import { TestBed } from '@angular/core/testing';
import { FIREBASE_CONFIG } from '../../config';
import { AUTH_SDK, DB_SDK, FIREBASE_ENABLED, FIREBASE_OPTIONS } from './tokens';

const OPTIONS = {
  apiKey: 'test-key',
  authDomain: 'demo.firebaseapp.com',
  projectId: 'demo-books',
  appId: '1:1:web:1',
  messagingSenderId: '1',
  storageBucket: 'demo.appspot.com',
};

const configure = (options: typeof FIREBASE_CONFIG) =>
  TestBed.configureTestingModule({ providers: [{ provide: FIREBASE_OPTIONS, useValue: options }] });

describe('Firebase tokens', () => {
  it('uses the config from config.ts', () => {
    expect(TestBed.inject(FIREBASE_OPTIONS)).toBe(FIREBASE_CONFIG);
  });

  it.each([
    [{ ...OPTIONS, apiKey: '' }, false],
    [{ ...OPTIONS, projectId: '' }, false],
    [OPTIONS, true],
  ])('is enabled only with apiKey and projectId', (options, expected) => {
    configure(options);
    expect(TestBed.inject(FIREBASE_ENABLED)).toBe(expected);
  });

  it('lazily creates the Firestore and Auth SDKs on one app', async () => {
    configure(OPTIONS);
    const db = await TestBed.inject(DB_SDK)();
    const auth = await TestBed.inject(AUTH_SDK)();
    expect(db.db.app.options.projectId).toBe('demo-books');
    expect(auth.auth.app).toBe(db.db.app);
  });
});
