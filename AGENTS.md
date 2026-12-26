# Agent Guidelines for E6B Flight Computer

E6B Flight Computer is a React Native and Expo app for pilots (flight
functions, conversions, weight and balance, METAR, and timers). See
[README.md](./README.md) for the features and
[docs/development-setup.md](./docs/development-setup.md) for environment setup
and Android builds. Agents must follow the rules in this file when they work in
this repo.

## Writing style

- Never use em dashes (or `--` used as one) anywhere: code comments, commit
  messages, PR descriptions, docs, or UI copy. Use a period, comma, or
  parentheses instead.
- Never use the special ellipsis character anywhere. If an ellipsis is needed,
  type three literal periods (`...`). This does not apply to JavaScript and
  TypeScript spread and rest syntax.
- Use plain, literal English. Never use idioms, slang, or figures of speech. For
  example, write "common estimate", not "rule of thumb".
- Always use the Oxford comma in a list of three or more items.
- These rules apply to UI copy, docs, code comments, commit messages, and PR
  descriptions.
- Keep comments short and only add them when the *why* isn't obvious from the
  code.
- UI text (labels, buttons, tab names, dialog copy) uses sentence case, for
  example "Load example". No ALL CAPS. Standard aviation acronyms and proper
  nouns keep their usual casing (METAR, VFR, CG, Mach).
- Screen titles, including every function and conversion title, use Title Case,
  for example "Density Altitude".

## Commands

- `npm start` (start the Metro bundler)
- `npm run lint` (ESLint, Expo config)
- `npm run typecheck` (TypeScript)
- `npm test` (Node's built-in test runner)
- CI (`.github/workflows/ci.yml`) runs all three checks on every push to `main`
  and every PR. Changes must pass locally before pushing.
- Every push to `main` publishes an installable APK
  (`.github/workflows/release-apk.yml`), so never push code
  to `main` that does not build.

## Testing

- Tests live next to the code in `src/lib/*.test.ts`.
- Write unit tests for any new or changed logic in `src/lib/`.
- Every flight function needs expected values in `functions.test.ts`. Calculate
  them by hand or take them from a published reference. Never copy them from the
  program's own output.
- There are no automated render tests. Check UI changes by running the app in
  light and dark, at phone and tablet widths.
- Do not consider a change done if lint, type checks, or tests fail.

## Code style and structure

- Use TypeScript for all new files.
- File names are kebab-case (`function-detail.tsx`).
- Use single quotes and trailing commas. Prefer functional components with
  hooks.
- Project layout:
  - `src/app/` (screens, Expo Router. Every file here is a route.)
  - `src/components/` (Material 3 components, keypad, graphics, and detail views)
  - `src/lib/` (calculations, units, and weather, with no React code)
  - `src/store.tsx` (saved settings, entries, favorites, and aircraft)
  - `src/theme.ts` (Material 3 color roles and fonts)

## Calculations

- `src/lib/` works in canonical units only: feet, knots, nautical miles, hours,
  degrees Celsius, inHg, US gallons, and pounds. Use `units.ts` to convert
  values when the user enters them and when the app shows them.
- To add a function, add an entry to `FUNCTIONS` in `functions.ts`. The list,
  detail screen, graphic, and guide all come from that entry.
- Never show a result for input that is missing, unreadable, or out of range.
  Return a plain sentence that explains the problem.
- Files in `src/lib/` import each other with the `.ts` extension, because the
  test runner loads them directly in Node.

## Design

- Follow Material 3. Use color roles from `theme.ts`, never fixed colors in
  components.
- Primary marks what the user enters, and tertiary marks what is calculated.
- Reuse the components in `src/components/ui.tsx`. Touch targets are at least 48
  dp, including `hitSlop`.

## Expo specifics

- Expo APIs change with every SDK release. Check the docs for the SDK version in
  `package.json` before using an Expo API.
- Add packages with `npx expo install <package>` so that the version matches the
  SDK. New packages must support both Android and iOS.
- Keep `react-native-worklets`, `react-native-reanimated`, and
  `react-native-gesture-handler` in `package.json`, even though the app does not
  import them. Expo Router needs them, and without these entries npm installs newer
  versions that break the Android build.
- Never commit or hand-edit `android/` or `ios/`. They are generated. Change
  native settings in `app.json`.
- Do not change the Android package name in `app.json`. Existing installs would
  not update.
- Do not commit secrets, and do not leave debug logging in the code.
