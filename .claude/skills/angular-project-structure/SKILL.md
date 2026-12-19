---
name: angular-project-structure
description: Organize or scaffold an Angular project's folders using the small-project structure. Use only when the user explicitly asks to restructure, reorganize, or scaffold the Angular folder layout, or asks where a new component/service should live.
disable-model-invocation: true
---

# Angular project structure (small project)

The target layout comes from the guide's small-project example. It groups code by kind: components in one folder, services in another. The guide's medium and large layouts are not captured here. If the project outgrows this layout, ask the user for that part of the guide before inventing a structure.

## Reference layout (from the guide)

```
/src
├── app
│   ├── components
│   │   ├── header
│   │   ├── footer
│   │   └── home
│   ├── services
│   │   └── api.service.ts
│   ├── mocks
│   ├── fakes
│   ├── mocks
│   ├── interfaces
│   ├── enums
│   ├── utils
│   ├── types
│   ├── any other type of folder you want to add
│   ├── app.component.ts
│   ├── app.module.ts
│   └── app-routing.module.ts
├── assets
├── environments
├── main.ts
├── index.html
└── styles.css
```

## Adapting it to this repo

The guide's example uses NgModules and `src/assets`. This repo uses standalone components (`app.ts`, `app.config.ts`) and Angular's `public/` folder, so keep the folder grouping and swap the pieces that no longer apply:

- Replace `app.component.ts`, `app.module.ts` and `app-routing.module.ts` with `app.ts`, `app.html`, `app.config.ts` and, when routes exist, `app.routes.ts`. Do not add NgModules.
- Leave static files in `public/` (images, `data/books.json`, CNAME). Do not create `src/assets`.
- Add `src/environments/` only when real per-environment values exist.

Target layout for this repo:

```
src
├── app
│   ├── components        # one folder per component: header, site-footer, hero, support, catalog, book-card, buy-dialog, photo-slider, toast
│   │   └── <name>
│   │       ├── <name>.ts
│   │       ├── <name>.html
│   │       └── <name>.spec.ts
│   ├── services          # books.service.ts, toast.service.ts
│   ├── util              # pure helpers (phone.ts, format.ts) and their specs
│   ├── models.ts
│   ├── config.ts
│   ├── app.ts / app.html / app.config.ts
├── lib/firebase.ts       # the only place that calls initializeApp (CLAUDE.md)
├── enums/status.ts       # status enums (CLAUDE.md)
├── main.ts
├── index.html
└── styles.css
```

`src/lib/firebase.ts` and `src/enums/status.ts` are required by the project's CLAUDE.md. They sit beside `app/`, not inside it, so keep them at those exact paths.

## Rules

1. A component gets its own folder under `components/`, named after the component, holding its `.ts`, `.html`, `.css` and `.spec.ts`. Single-file components still get a folder, so the layout stays uniform.
2. Services go in `services/`. File names end in `.service.ts`.
3. Any other entities goes under the corresponding folder: `enums/`, `util/`, etc.
4. Keep `app.*` root files at the top of `app/`.
5. Use kebab-case file names and the Angular suffixes (`.service.ts`, `.spec.ts`).

## How to work

- When asked to **restructure**: list the planned moves first (old path → new path), then use `git mv` so history follows the files. Update every import and the `templateUrl`/`styleUrl` paths, then run the build and tests (`npm run build`, `npm test`) and report any failures.
- When asked **where something belongs**: answer with the path from the rules above. Don't move anything.
- When **scaffolding**: create the component folder with the Angular CLI (for example `ng generate component components/<name>`) and check the generated files match the rules.
- Never read or edit `.env*`, service-account files or auth configuration, as CLAUDE.md requires (check `.claude/settings.json` for the deny list).
