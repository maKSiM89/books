import type { createDbSdk } from '../services/firebase/firestore.sdk';

export type DbSdk = ReturnType<typeof createDbSdk>;
