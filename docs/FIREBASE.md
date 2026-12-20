# Firebase setup for the book shop

Connects the Angular app to Firebase for two parts:

- **Shop** (`/`) reads books from Firestore (public, no login).
- **Admin** (`/admin`, `src/app/admin/`) signs in with email/password and writes books.

Stack: modular `firebase` JS SDK only. Auth (email/password) and `firebase/firestore/lite`. No AngularFire. No Cloud Storage (photos are stored inside the book document).

Verified against the official docs, see [Sources](#sources). Items marked **(unverified)** were not confirmed.

---

## 1. Console setup (one time)

1. **Create project**: [console.firebase.google.com](https://console.firebase.google.com) → Add project.
2. **Register web app**: Project settings → Your apps → Web (`</>`). Copy the `firebaseConfig` object. It goes into `src/app/config.ts` (see §3). The config is public; it identifies the project and does not grant access. Access is controlled by Auth and rules.
3. **Enable Email/Password**: Build → Authentication → Sign-in method → Email/password → Enable → Save.
4. **Create the database**: Build → Firestore Database → Create database → **Production mode** → pick a region (cannot be changed later).
5. **Create the admin user**: Authentication → Users → Add user (email + password). Copy the user's **UID**.
6. **Mark the user as admin**: Firestore → Start collection `admins` → Document ID = the UID from step 5 → no fields needed (existence is the flag). Created manually, never by the app.
7. **Authorized domains**: Authentication → Settings → Authorized domains → add the custom domain **without** the trailing dot from `public/CNAME` (`www.books-rpzv.uz.ua`). Also add the `*.github.io` host if the GitHub Pages URL is used directly. **(unverified: default entries and exact menu path; check the console.)**
8. **Deploy rules** (§5) before first use. Until rules are deployed, production mode denies access.

---

## 2. Data model

### `books/{autoId}`

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | non-empty |
| `price` | number | yes | ≥ 0; UI currency is грн |
| `status` | `'sell' \| 'progress' \| 'sold'` | yes | default `'sell'` (matches `STATUS` in `src/app/models.ts`) |
| `photos` | string[] | yes | ≥ 1 entry; each is a `data:image/...;base64,...` URL |
| `author` | string | no | |
| `date` | number \| string | no | as in `models.ts` |
| `pages` | number | no | |
| `createdAt` | number | yes | `Date.now()` in ms; used for sort order |

Document ID is auto-generated (`addDoc`). Do not store IDs in fields.

**Size limit.** A document can be at most 1 MiB (1,048,576 bytes); a single field value at most 1 MiB − 89 bytes ([quotas](https://firebase.google.com/docs/firestore/quotas)). Base64 adds about 33% to image bytes. The whole document must fit in 1 MiB, so:

- Resize in the browser to a max edge around 1000–1200 px, JPEG quality ~0.7–0.8.
- Before saving, sum the string lengths of `photos` and reject the save with a clear error if the total exceeds about **900,000 characters** (safety margin for the other fields). **(the 900 KB figure is our own margin, not from the docs.)**

### `admins/{uid}`

- Document ID = Firebase Auth UID. Fields: none required.
- Existence means "admin". Only created in the console (§1 step 6).
- Clients may read only their own document; no client writes.

---

## 3. Code contract

### `src/app/config.ts`

Fill the placeholders with the web config from §1 step 2:

```ts
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
```

- While `projectId` (or `apiKey`) is empty, Firebase is **not configured**:
  - The shop reads `public/data/books.json` instead of Firestore.
  - `/admin` shows "Firebase is not configured".
- Never put passwords, service-account keys or admin SDK credentials in the repo.

### SDK usage

```ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore/lite';
```

- `firebase/firestore/lite` is the REST-based build of Firestore. It has **no realtime listeners** (`onSnapshot` is not available), no offline cache, and fails while offline. It is smaller than the full SDK. Source: [Firestore Lite](https://firebase.google.com/docs/firestore/solutions/firestore-lite). **(import path confirmed in the Lite docs via search result; the page itself was not fully readable.)**
- Use Lite on **both** sides. The shop loads once per visit and does not need live updates.
- Firestore functions (`collection`, `doc`, `getDocs`, `query`, `orderBy`, `addDoc`, `setDoc`, `updateDoc`, `deleteDoc`, `writeBatch`) are imported from `firebase/firestore/lite`. **(Lite availability of each function: unverified, check the [Lite API reference](https://firebase.google.com/docs/reference/js/firestore_lite).)**
- Lazy-load the Firebase modules only in the admin route and the shop's data service, so the shop's first paint does not wait on the SDK when `config.ts` is empty.

### Shop (`/`)

- **Read**: `getDocs(query(collection(db, 'books'), orderBy('createdAt', 'desc')))`.
- Map each doc to `Book` (`id` from `doc.id`).
- Filter/sort client-side if needed. A `where('status', '==', ...)` plus `orderBy` needs a composite index; prefer client-side filtering for ~20–100 books.
- Shop is read-only. It sends no writes.
- If not configured, fall back to `public/data/books.json` (current behaviour).

### Admin (`/admin`)

| Action | Firestore / Auth call |
|---|---|
| Login | `signInWithEmailAndPassword(auth, email, password)` |
| Logout | `signOut(auth)` |
| Session state | `onAuthStateChanged(auth, cb)` (Auth, not Firestore) |
| Admin check | after login, `getDoc(doc(db, 'admins', user.uid))`; if it does not exist, sign out and show "no access" |
| List books | `getDocs(query(collection(db, 'books'), orderBy('createdAt', 'desc')))` |
| Add | `addDoc(collection(db, 'books'), data)` with `createdAt: Date.now()` |
| Edit | `updateDoc(doc(db, 'books', id), data)` (do not change `createdAt`) |
| Delete | `deleteDoc(doc(db, 'books', id))` after confirmation dialog |
| Import 18 existing books | only when `books` is empty: `writeBatch(db)`, one `set` per book with `doc(collection(db,'books'))` ID, then `commit()` |

Notes:

- Login uses `createUserWithEmailAndPassword` only if we ever add sign-up. Admin accounts are created in the console, so the app does **not** need sign-up. **(verified: the docs say a user is created on first sign-in via the sign-up call; the app only uses sign-in.)**
- Every write is also checked server-side by rules (§4). The client check is only UX.
- Errors from Firestore (`permission-denied`, `unavailable`, `invalid-argument`) go into the error dialog with the server's message. **(error code names: unverified, check the [Firestore error reference](https://firebase.google.com/docs/reference/js/firestore_.firestoreerror).)**

Auth functions are imported from `firebase/auth`. Source: [Password auth](https://firebase.google.com/docs/auth/web/password-auth), [Auth web start](https://firebase.google.com/docs/auth/web/start).

---

## 4. Security rules

File: `firestore.rules` at repo root. Full file:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }

    function validBook(d) {
      return d.keys().hasOnly(['title', 'price', 'status', 'photos', 'author', 'date', 'pages', 'createdAt'])
        && d.title is string && d.title.size() > 0 && d.title.size() <= 200
        && d.price is number && d.price >= 0
        && d.status in ['sell', 'progress', 'sold']
        && d.photos is list && d.photos.size() >= 1 && d.photos.size() <= 20
        && d.createdAt is number
        && (!('author' in d) || d.author is string)
        && (!('date' in d) || d.date is number || d.date is string)
        && (!('pages' in d) || d.pages is number);
    }

    match /books/{bookId} {
      allow read: if true;
      allow create: if isAdmin() && validBook(request.resource.data);
      allow update: if isAdmin() && validBook(request.resource.data);
      allow delete: if isAdmin();
    }

    match /admins/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if false;
    }
  }
}
```

Points:

- Public read of `books`; writes admin-only. `admins` readable only by that user; never writable by clients (writes happen in the console, which bypasses rules).
- `exists()` counts toward the rules limit of **10** `exists()/get()` calls per request ([limits](https://firebase.google.com/docs/firestore/security/rules-structure)). The admin check uses one.
- **(unverified: exact rules-language function names and types such as `is string`, `keys().hasOnly()`, `size()`, `in`; the docs pages fetched did not show them. Check the [rules reference](https://firebase.google.com/docs/reference/rules/rules.md.txt) before deploying.)**
- Photo size is enforced by the client (§2). Rules cap only the photo count; optionally also cap total string size if verified in the reference.

### `firebase.json` (repo root)

```json
{
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

Created by `firebase init firestore` or written by hand. Rerunning `firebase init` resets its section of `firebase.json` to defaults ([CLI](https://firebase.google.com/docs/cli)).

### Deploy

```
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use <project-id>
npx -y firebase-tools@latest deploy --only firestore:rules
```

- `firebase deploy --only firestore:rules` deploys rules for every database in `firebase.json` ([manage & deploy](https://firebase.google.com/docs/rules/manage-deploy)).
- **Rules in the repo overwrite rules in the console.** Make rule changes in the repo, not the console ([manage & deploy](https://firebase.google.com/docs/rules/manage-deploy)).
- `npx -y firebase-tools@latest` form: **(unverified: docs show the global `firebase` command; `npx` form is the same CLI but not confirmed in the docs.)** Global install alternative: `npm i -g firebase-tools`.
- `login` and `use` subcommands: **(unverified in this run; standard CLI commands.)**

---

## 5. Local testing

- **Emulator** (no real data touched): `npx -y firebase-tools@latest emulators:start --only firestore`. Firestore emulator on port **8080**; Emulator UI on **4000** ([emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore)). **(`--only firestore` flag: unverified against the emulator page; the page showed `emulators:start --import`.)**
- Connecting the app to the emulator (`connectFirestoreEmulator(db, 'localhost', 8080)`, `connectAuthEmulator`): **(unverified: standard SDK helpers, not fetched.)** Use only in dev, behind a flag.
- Unit tests mock Firebase (Vitest/Jasmine mocks). No emulator needed for tests.
- Rules can be tested in the emulator (rules are evaluated for the Firestore emulator per its docs) **(unverified exact statement)**.
- Real project: `ng serve` with real `config.ts`. Use a test admin account, not the owner's.

---

## 6. Free tier limits (Spark / no-cost quota)

From [Firestore quotas](https://firebase.google.com/docs/firestore/quotas) and [pricing](https://firebase.google.com/pricing):

| Resource | Free quota |
|---|---|
| Stored data | 1 GiB |
| Document reads | 50,000 / day |
| Document writes | 20,000 / day |
| Document deletes | 20,000 / day |
| Network egress | 10 GiB / month |

- Quota resets around midnight Pacific time. Each project gets one free database.
- Document size limit 1 MiB (§2). Base64 photos are the main cost driver: 1 GiB ≈ a few thousand books at ~200 KB each.
- Reads are per document returned: the shop reading 18–100 books per visit is well within 50K/day.
- **Cloud Storage is not available on Spark** (requires Blaze), so photos stay in Firestore. Source: pricing page.
- Auth email/password: **(unverified: pricing table lists an Auth allowance, but the email/password line was not confirmed.)**

---

## 7. Remaining work checklist

- [ ] Console: project, web app, Email/Password, Firestore (production), admin user, `admins/{uid}` doc.
- [ ] Authorized domain: `www.books-rpzv.uz.ua` (no trailing dot) and GitHub Pages host.
- [ ] Fill `FIREBASE_CONFIG` in `src/app/config.ts`.
- [ ] Add `firestore.rules` and `firebase.json` (§4); confirm rules syntax against the rules reference.
- [ ] `deploy --only firestore:rules`.
- [ ] Shop: switch from `books.json` to Lite `getDocs`, keep `books.json` fallback when unconfigured.
- [ ] Admin: login/logout, guard by `admins/{uid}`, list/add/edit/delete, validation (title, price, status default `sell`, ≥1 photo), resize photos, 900 KB total check, success popup, error dialog showing the server's message.
- [ ] Admin: "Import 18 existing books" shown only when `books` is empty; uses `writeBatch`.
- [ ] `/admin` on GitHub Pages: route fallback (`404.html` copy of `index.html`) and `deploy.yml` change. **(GitHub Pages SPA routing approach: unverified; confirm in the existing `deploy.yml`.)**
- [ ] Tests with mocked Firebase; run tests and build.
- [ ] Verify all **(unverified)** items above; update this file.

---

## Sources

Checked with the web fetch/search tools:

- [Firestore quotas and limits](https://firebase.google.com/docs/firestore/quotas) (1 MiB document, 1 MiB − 89 B field, free-tier daily quotas)
- [Firestore pricing / Spark](https://firebase.google.com/pricing) (free quotas, Cloud Storage not on Spark)
- [Firestore Lite Web SDK](https://firebase.google.com/docs/firestore/solutions/firestore-lite) (REST-based, no realtime listeners, `firebase/firestore/lite`)
- [Firestore Security Rules: get started](https://firebase.google.com/docs/firestore/security/get-started) (match blocks, `request.auth`)
- [Security rules limits](https://firebase.google.com/docs/firestore/security/rules-structure) (10 `exists()/get()` calls per request)
- [Manage and deploy Firebase Security Rules](https://firebase.google.com/docs/rules/manage-deploy) (`--only firestore:rules`, rules overwrite console)
- [Firebase CLI](https://firebase.google.com/docs/cli) (`--only`, `firebase.json` rules key, init resets)
- [Password auth](https://firebase.google.com/docs/auth/web/password-auth) (enable Email/Password, sign-in/out functions, `firebase/auth`)
- [Auth web start](https://firebase.google.com/docs/auth/web/start) (`getAuth`)
- [Firestore emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore) (port 8080, UI 4000)
- [Add data](https://firebase.google.com/docs/firestore/manage-data/add-data) (`addDoc`, `doc()` auto-ID, `serverTimestamp`)
- [Web setup](https://firebase.google.com/docs/web/setup) (`initializeApp` from `firebase/app`)

Not confirmed from the docs (marked above): authorized-domain defaults and menu path, Auth email/password free-tier line, `npx` form of the CLI, `login`/`use` commands, emulator `--only firestore`, `connectFirestoreEmulator` helper, rules-language functions used in §4, Lite availability of each Firestore function, Firestore error codes, GitHub Pages SPA routing.
