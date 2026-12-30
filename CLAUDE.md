# SKUD frontend

- Before any change to the interface, read `DESIGN.md`: what each colour means, sizes, wording, components.
- Colours live in `src/app/styles/global.scss` and `DESIGN.md`; change both. `src/app/styles/design.test.ts`
  fails when they differ, when a colour pair is hard to read, or when a component hard-codes a colour.
- New interface text: `t("…")` with Russian as the key, plus entries in `src/shared/i18n/dict/en.ts` and `kk.ts`.
- Checks: `npm test`, `npm run typecheck`, `npx biome lint src`.
