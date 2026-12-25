import { inject, InjectionToken } from '@angular/core';
import { FIREBASE_CONFIG } from '../../config';
import type { AuthSdk } from './auth.sdk';
import type { DbSdk } from '../../types/db-sdk.type';

export const FIREBASE_OPTIONS = new InjectionToken<typeof FIREBASE_CONFIG>('FIREBASE_OPTIONS', {
  providedIn: 'root',
  factory: () => FIREBASE_CONFIG,
});

export const FIREBASE_ENABLED = new InjectionToken<boolean>('FIREBASE_ENABLED', {
  providedIn: 'root',
  factory: () => {
    const { apiKey, projectId } = inject(FIREBASE_OPTIONS);
    return !!(apiKey && projectId);
  },
});

/** SDK завантажується окремими чанками лише тоді, коли справді потрібен. */
export const DB_SDK = new InjectionToken<() => Promise<DbSdk>>('DB_SDK', {
  providedIn: 'root',
  factory: () => {
    const config = inject(FIREBASE_OPTIONS);
    return () => import('./firestore.sdk').then((m) => m.createDbSdk(config));
  },
});

export const AUTH_SDK = new InjectionToken<() => Promise<AuthSdk>>('AUTH_SDK', {
  providedIn: 'root',
  factory: () => {
    const config = inject(FIREBASE_OPTIONS);
    return () => import('./auth.sdk').then((m) => m.createAuthSdk(config));
  },
});
