import { FirebaseApp, FirebaseOptions, getApps, initializeApp } from 'firebase/app';

export const firebaseApp = (config: FirebaseOptions): FirebaseApp =>
  getApps()[0] ?? initializeApp(config);
