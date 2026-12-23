import { FirebaseOptions } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { firebaseApp } from './app.sdk';

export const createAuthSdk = (config: FirebaseOptions) => ({
  auth: getAuth(firebaseApp(config)),
  signInWithEmailAndPassword,
  signOut,
});

export type AuthSdk = ReturnType<typeof createAuthSdk>;
