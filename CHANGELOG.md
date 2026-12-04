# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.3.3] - 2026-12-04

### Fixed

- `isOxogError`, `isValidationError` and `isPluginError` returned `false` for errors created by the other build of the package (an ESM app imports `@oxog/types` while a CommonJS dependency requires it, so each build has its own error classes), so code that caught such an error could not recognize it. The error classes now carry a non-enumerable `Symbol.for` brand that both builds share, and the guards accept it; `isOxogError` still accepts every subclass and `isValidationError`/`isPluginError` still reject the other subclass. `instanceof` is unchanged and still compares class identity.

### Documentation

- README: new "ESM and CommonJS" section. When one process loads both builds (an ESM app imports `@oxog/types` and a CommonJS dependency requires it), `OxogError`, `ValidationError` and `PluginError` exist twice, so `instanceof` fails for errors from the other build, while the type guards (`isOxogError`, `isResult`, `isPlugin` and the others) work with either build. The section says how to avoid it: load one format, or use the type guards instead of `instanceof`.

## [1.3.2] - 2026-12-04

### Fixed

- `isResult` returned `true` for any plain `{ ok: true, value }` or `{ ok: false, error }` record (for example a deserialized API response), narrowing it to `Result` although it has none of the `Result` methods, so the next `.map()`/`.match()`/`.unwrap()` threw `TypeError: ... is not a function`. It now also requires the `Result` methods; results from another copy of the package still pass.
- `isPlugin` accepted plugins whose optional members had the wrong type (`dependencies: 'logger'`, `dependencies: [1]`, `onInit: true`), so a kernel trusting the guard iterated a string's characters or called a non-function. When present, `dependencies` must now be an array of strings and `onInit`/`onDestroy`/`onError` must be functions.
- `ResultUtils.tryCatch`/`fromPromise` threw a `TypeError` instead of returning `Err` (and `Err#unwrap` threw that `TypeError` instead of its own error) when the failure value could be neither JSON-serialized nor converted with `String()`, such as a null-prototype object with a throwing getter. A thrown object whose `toJSON()` returns `undefined` produced an empty message. Both now fall back to a description such as `[object Object]`, and the value is still kept as `cause`.

## [1.3.1] - 2026-12-02

### Documentation

- README: the "Plugin System" listing showed `install`, `onInit`, `onDestroy` and `onError` as function properties; `Plugin` declares them as methods (so a context-agnostic plugin can be registered with a kernel that has a specific context type). The listing now matches the declaration.
- README: removed the `npm run example:01-basic-plugin` instructions (the package has no `example:*` scripts) and the stale "229 tests across 7 test files" count.

### Added

- Every README example is compiled and run by `tests/readme/readme-examples.test.ts`, with a drift guard that fails when a README code block changes without the test.
- `examples/` is type-checked by `npm run typecheck` (new `tsconfig.examples.json`: strict, `verbatimModuleSyntax`, `@oxog/types` mapped to the source), and `tests/examples/examples.test.ts` runs every example against the source and checks that each one uses only syntax Node's type stripping accepts, so the examples can no longer rot.

### Fixed

- `examples/02-result-type` imported the `Result` type as a value, which fails at load under Node's type stripping (no runtime export named `Result`); its "complex chaining" step threw out of `map()` (which does not catch) instead of failing the chain, so the example crashed. It now uses `import type` and `flatMap()` returning `Err`.
- `examples/09-maybe-promise` called `.then()` directly on `MaybePromise` values, which crashes when the value is synchronous (`TypeError: getData(...).then is not a function`). It now normalizes with `Promise.resolve(...)`, as a `MaybePromise` consumer must.
- The other examples compiled with errors under strict type checking or did not parse; each now type-checks and runs: `05` (object literal with `as` keys, an undefined `Optional` type), `11` (`'\1b'` octal escape instead of `'\x1b'`), `14` (unescaped apostrophe in a string), `15` (imports of names its modules do not export, an event payload with an undeclared field), and smaller strictness errors in `04`, `06`, `07`, `12` and `13`. `14` and `15` no longer use constructor parameter properties, which Node's type stripping rejects.

## [1.3.0] - 2026-12-02

### Fixed

- `DeepPartial`, `DeepReadonly` and `DeepMutable` stopped at `Map`, `ReadonlyMap`, `Set` and `ReadonlySet` (they matched `Builtin` through `Symbol.toStringTag`), so values inside them were not made partial, readonly or mutable: `DeepPartial<{ users: Map<string, User> }>` still required complete `User` values. They now recurse into the values and keep the container type (`DeepPartial<Map<K, V>>` is `Map<K, DeepPartial<V>>`, `DeepPartial<Set<T>>` is `Set<DeepPartial<T>>`). Values that compiled before still do. `DeepRequired` still treats `Map`/`Set` as leaves, because recursing there would reject values that compile today; other built-ins (`Promise`, `WeakMap`, `Date`, ...) stay leaves everywhere.
- `KeysOfType<T, V>` included `undefined` when `T` has optional properties, so `Pick<T, KeysOfType<T, V>>` did not compile (`Type 'undefined' is not assignable to type 'keyof T'`). `undefined` is now excluded; optional properties whose type includes `undefined` still do not match a `V` without it.

### Added

- Type tests for every utility type (`tests/unit/utils.types.test.ts`, checked by `npm run typecheck`).

## [1.2.1] - 2026-12-02

### Fixed

- `Err#unwrap()` described an object that referenced the same value twice as circular: `Err({ from: x, to: x }).unwrap()` threw `... {"from":{...},"to":"[Circular]"}`. Only real cycles are written as `"[Circular]"` now.
- `ResultUtils.tryCatch()` and `ResultUtils.fromPromise()` lost a thrown or rejected value that is not an `Error`: it became `new Error('[object Object]')` with no reference to the original. The `Error` now keeps the value as `cause` and describes objects as JSON (`{"code":"E_DB"}`); strings and other primitives keep their message. A thrown null-prototype object no longer makes `tryCatch()` itself throw a `TypeError`.

## [1.2.0] - 2026-12-02

### Added

- `typesVersions` for TypeScript projects with `moduleResolution: "node"` (node10), which ignores `exports`: `@oxog/types/plugin`, `/result`, `/errors`, `/guards`, `/events`, `/utils` and `/constants` now resolve to their type declarations there.

### Changed

- Tooling: adopted oxog-standard (ESLint 10 with typescript-eslint type-checked rules, TypeScript 5.9, publint and Are The Types Wrong in `test:package`, managed CI and release workflows). Lint fixes in the sources are type-only; the built JavaScript and declarations are unchanged.

## [1.1.2] - 2026-11-30

### Fixed
- A context-agnostic `Plugin` could not be passed to a kernel with a specific context type (`Plugin<unknown>` was not assignable to `Plugin<MyContext>`). Plugin hooks are now declared with method syntax, which keeps them assignable across context types.

## [1.1.1] - 2026-11-30

### Fixed
- Build metadata files (`metafile-*.json`) are no longer shipped in the package.

## [1.1.0] - 2026-11-30

Includes the unreleased 1.0.3 changes below.

### Added
- Error classes accept standard error options: `new OxogError(message, code, context, { cause })` (also `ValidationError` and `PluginError`).
- `Err(...).unwrap()` sets the original error as `cause`.
- `isPlugin<TContext>()` narrows to `Plugin<TContext>`.
- `EventHandler` and `TypedEventEmitter` accept any object type, so plain `interface` event maps work without an index signature.
- `./package.json` export.

### Fixed
- CommonJS consumers resolved ESM type declarations (`require` now points at `index.d.cts`), which broke type checking under `moduleResolution: node16/nodenext`.
- Constructing errors threw on runtimes without the V8-only `Error.captureStackTrace`.
- `OXOG_VERSION` is checked against `package.json` in tests.
- Linting was broken (missing `typescript-eslint`, invalid rule) and tests were never type-checked; both now run in CI on Node 18–24.

### Changed
- `npm test` runs once instead of watching; `prepublishOnly` runs lint, type checks, coverage, build and an installed-package check.
- Publishing uses npm trusted publishing (OIDC) from GitHub Actions.

## [1.0.3] - 2026-01-25 (not published)

### Added
- `flatMap` method to `Result` type for chaining operations that return `Result` (like Rust's `and_then`)
- `ResultUtils` namespace with utility functions:
  - `tryCatch<T>(fn: () => T)` - Wraps throwing functions into `Result<T, Error>`
  - `fromPromise<T>(promise: Promise<T>)` - Wraps promises into `Promise<Result<T, Error>>`
  - `all<T, E>(results: Result<T, E>[])` - Combines multiple Results into `Result<T[], E>`
- 21 new tests for `flatMap`, `ResultUtils`, and edge cases

### Fixed
- `unwrap()` now safely handles edge cases that previously crashed:
  - Circular references (now shows `[Circular]` instead of throwing)
  - `BigInt` values (now converts to string instead of throwing)
  - `Error` objects (now shows error message instead of `{}`)
  - `Symbol` values (now shows `Symbol(name)` instead of `undefined`)
  - Functions (now shows `[Function]` instead of `undefined`)

### Improved
- Documentation examples now include proper import statements
- Total test count increased from 229 to 250

## [1.0.2] - 2026-01-17

### Added
- New utility types: `ValueOf`, `RequireKeys`, `OptionalKeys`, `KeysOfType`, `NonNullish`, `Mutable`, `DeepMutable`, `Tuple`, `ArrayElement`, `LiteralUnion`
- Tests for `constants.ts` module (OXOG_PLUGIN, OXOG_KERNEL, OXOG_VERSION, ErrorCodes)
- 37 new tests for utility types and constants

### Changed
- `constants.ts` now included in test coverage
- Total test count increased from 192 to 229

### Fixed
- `tsup.config.ts` duplicate configuration removed
- `PluginError` now always includes `pluginName` in context for consistent debugging

### Improved
- Package exports now include sub-module paths for semantic imports
- All runtime code now has 100% test coverage

## [1.0.1] - 2026-01-15

### Fixed
- Removed accidental prismjs runtime dependency from package.json
- Fixed vitest.config.ts to exclude website folder from coverage
- Removed stale compiled vite.config.js from website

### Changed
- Added prismjs and @types/prismjs to website devDependencies (website-only)
- Updated OXOG_VERSION constant to 1.0.1

### Improved
- Cleaner coverage report (src only: errors.ts, guards.ts, result.ts)
- Zero runtime dependencies maintained as per spec

## [1.0.0] - 2026-01-15

### Added
- Initial release of @oxog/types
- Micro-kernel plugin architecture with Plugin<T> and Kernel<T> interfaces
- Rust-inspired Result<T, E> type for functional error handling
- Comprehensive error classes (OxogError, ValidationError, PluginError)
- Runtime type guards (isPlugin, isKernel, isOk, isErr, isResult, etc.)
- Utility types (Branded, DeepPartial, DeepReadonly, DeepRequired, MaybePromise, etc.)
- Event system types (EventMap, EventHandler, TypedEventEmitter)
- JSON types (JsonPrimitive, JsonArray, JsonObject, JsonValue)
- Object utilities (Prettify, StrictOmit, StrictPick, NonEmptyArray, etc.)
- Well-known symbols and constants (OXOG_PLUGIN, OXOG_KERNEL, OXOG_VERSION)
- 100% test coverage with 192 tests
- 15 comprehensive examples demonstrating all features
- LLM-optimized documentation (llms.txt)
- GitHub Actions workflows for CI/CD
- Dual build system (ESM + CJS) with TypeScript declarations

### Features
- Zero runtime dependencies
- TypeScript strict mode support
- Bundle size under 3KB (2.46 KB ESM, 2.55 KB CJS)
- Universal (Node.js + Browser) compatibility
- Node.js >= 18 support
- TypeScript >= 5.0 support

### Documentation
- Comprehensive README with badges and examples
- LLM-native documentation for AI assistance
- Well-documented API with JSDoc comments
- Real-world integration example
- Architecture documentation (IMPLEMENTATION.md, SPECIFICATION.md)

### Testing
- Vitest test runner with V8 coverage provider
- Unit tests for all modules
- Integration tests
- 100% code coverage on runtime code
