# 📚 Книжковий Миколай

Благодійний книжковий ярмарок на підтримку закарпатських військових.
Організатори: Рух підтримки закарпатських військових та ЗОУНБ ім. Ф. Потушняка.

Вимоги проєкту: [REQUIREMENTS.md](REQUIREMENTS.md)

## Commands

```bash
npm install
npm start                          # dev server at http://localhost:4200
npm test                           # ng test (Vitest + jsdom)
npm test -- --no-watch             # single run, as in CI
npm test -- --include src/app/util/phone.spec.ts   # one spec file
npm run build                      # production build → dist/books/browser
npm run watch                      # development build with --watch
```

There is no lint script. Formatting uses Prettier (`.prettierrc`, `.editorconfig`).

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: `npm ci` → `npm test -- --no-watch` → `npm run build` → GitHub Pages. A failing test blocks the deploy. `public/CNAME` holds the custom domain. Pages must be set to Source: GitHub Actions.

## Architecture

This is a single-page Angular 22 app (standalone components, signals, no NgModules) for a charity book fair. The site is in Ukrainian; keep user-facing copy in Ukrainian.

## Docs that are out of date

- `.claude/skills/angular-project-structure/SKILL.md` describes a target layout that includes `src/lib/` and `src/enums/`. Check the actual tree before following it.
