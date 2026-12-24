# @joshuan/tooling

Strict presets for the common Next/Nest/Clean Architecture repository layout. The ESLint and
Vitest exports are factories because application paths, test setup, FSD layers, and coverage floors
are product choices.

`createApplicationEslintConfig({ forbidServerImports: true })` forbids static imports of `server`
code, types included, in `webFiles`. It works with `fsd: false`, which turns off the FSD layer rules
only, and is off by default. It is a `@typescript-eslint/no-restricted-imports` entry: an entry of
the same rule in `additionalConfigs` for the same files replaces it. A dynamic `import()` is not
checked.

The Vitest presets run web tests in `jsdom`, an optional peer dependency the application installs
itself. An application whose web tests need no DOM sets `webEnvironment: 'node'` instead. Vitest 3,
4 and 5 are supported.
