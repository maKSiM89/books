# General

Do:
- If you see that the prompt is too generous please let me know to rebuild the intention with ask for more consize answer or a smaller scope.

Do not:

- Do not run tests or linters, or otherwise verify changes. Verification is the developer's job.


# Secrets

#Credential values must never be written inline to .mcp.json

# Project structure

- Single responsibility: one entity per file. Every entity lives in its own file, exported or not. The entity kinds are:
  - interface, type alias, enum, constant (a `const` holding data, lookup tables or label maps);
  - fake (a hand-written test double, e.g. `fakeDb`, `fakeAuth`);
  - mock (a stubbed or spied test helper, e.g. `fakeImaging` built on `vi.fn`);
  - any other exported `class` or `const` that is not a component, service or directive.
- Never declare an entity inside a component, service, spec or other file, even if it is used only there.
- Folders:
  - interfaces → `src/app/interfaces/`
  - types → `src/app/types/`
  - enums → `src/app/enum/`
  - constants → `src/app/constants/`
  - fakes and mocks → `src/app/testing/`
- File names are kebab-case of the entity name:
  - interfaces have no suffix: `interface BooksFile` → `interfaces/books-file.ts`;
  - types, enums and constants take a suffix matching their folder: `type SortMode` → `types/sort-mode.type.ts`, `enum STATUS` → `enum/book-status.enum.ts`, `const STATUS_LABELS` → `constants/book-status-labels.const.ts`;
  - fakes and mocks take `.fake.ts` or `.mock.ts`: `fakeDb` → `testing/fake-db.fake.ts`, `fakeImaging` → `testing/fake-imaging.mock.ts`.
- Import with a relative path, e.g. `import { BooksFile } from '../interfaces/books-file';`.
- When you touch code that breaks this rule, move the declaration to the right folder and update the imports in the same change.
