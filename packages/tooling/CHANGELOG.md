# @joshuan/tooling

## 0.2.0

### Minor Changes

- d03dc56: Add `forbidServerImports` to the ESLint preset, which keeps server code out of browser code also with `fsd: false`, and `webEnvironment` to the Vitest presets. Declare `jsdom`, the default web test environment, as an optional peer dependency and accept Vitest 5.

## 0.1.5

### Patch Changes

- Use the native eslint-plugin-boundaries 7 policy and entity-selector syntax in the shared application config.

## 0.1.4

### Patch Changes

- Upgrade eslint-plugin-boundaries to the maintained 7.x line and remove its vulnerable pinned Handlebars dependency.

## 0.1.3

### Patch Changes

- Use the current ESLint React plugin release so the shared config supports both ESLint 9/TypeScript 5 and ESLint 10/TypeScript 6 consumers without invalid peer dependencies.

## 0.1.2

### Patch Changes

- Use the consumer's Vitest 3 or 4 installation instead of installing a conflicting private copy.

## 0.1.1

### Patch Changes

- Allow consumers to use either ESLint 9 or ESLint 10.

## 0.1.0

### Minor Changes

- Publish the initial shared infrastructure packages extracted from the Legere family of services.

### Patch Changes

- Updated dependencies
  - @joshuan/next-config@0.1.0
