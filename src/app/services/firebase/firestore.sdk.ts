import { FirebaseOptions } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore/lite';
import { firebaseApp } from './app.sdk';

export const createDbSdk = (config: FirebaseOptions) => ({
  db: getFirestore(firebaseApp(config)),
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  writeBatch,
});

export type DbSdk = ReturnType<typeof createDbSdk>;
