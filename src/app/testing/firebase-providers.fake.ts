import { Provider } from '@angular/core';
import { AUTH_SDK, DB_SDK, FIREBASE_ENABLED } from '../services/firebase/tokens';
import { fakeAuth } from './fake-auth.fake';
import { fakeDb } from './fake-db.fake';

export function firebaseProviders(db = fakeDb(), auth = fakeAuth(), enabled = true): Provider[] {
  return [
    { provide: FIREBASE_ENABLED, useValue: enabled },
    { provide: DB_SDK, useValue: async () => db },
    { provide: AUTH_SDK, useValue: async () => auth },
  ];
}
