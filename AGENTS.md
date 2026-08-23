# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

## Cloud Agent development

- Install: `npm ci` (runs automatically via `.cursor/environment.json`).
- Web dev server: `npm run web` or the **Expo Web** terminal (port 8081).
- Typecheck: `npx tsc --noEmit`
- Scoring invariants: `npm run simulate`
- Palette checks: `npm run palette`
- Phase 1 uses mock data only; no backend or secrets are required for local development.
