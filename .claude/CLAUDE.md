## Firebase rules

- Use the modular SDK (v9+) only; never the namespaced or compat API.
- Import db/auth from src/lib/firebase.ts; never call initializeApp elsewhere.
- Use getDoc/getDocs for one-off reads; onSnapshot only for live UI, and always unsubscribe.
- Status fields must use the enums in src/enums/status.ts; validate before writing.
- setDoc overwrites the whole doc; use updateDoc or { merge: true } for partial updates.
- Use serverTimestamp() for timestamps.
- Never read or edit .env\*, service-account files or auth configuration.
