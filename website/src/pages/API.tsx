import { CodeBlock } from '@/components/common/CodeBlock';

export function API() {
  const resultTypeCode = `type Result<T, E> = Ok<T> | Err<E>;

interface Ok<T> {
  readonly ok: true;
  readonly value: T;
  readonly error?: never;

  map<U>(fn: (value: T) => U): Result<U, never>;
  flatMap<U, F>(fn: (value: T) => Result<U, F>): Result<U, F>;
  mapErr<F>(fn: (error: never) => F): Ok<T>;
  match<U>(handlers: { ok: (value: T) => U; err: (error: never) => U }): U;
  unwrap(): T;
  unwrapOr(defaultValue: T): T;
  unwrapOrElse<U>(fn: (error: never) => U): T;
}

interface Err<E> {
  readonly ok: false;
  readonly value?: never;
  readonly error: E;

  map<U>(fn: (value: never) => U): Err<E>;
  flatMap<U, F>(fn: (value: never) => Result<U, F>): Err<E>;
  mapErr<F>(fn: (error: E) => F): Result<never, F>;
  match<U>(handlers: { ok: (value: never) => U; err: (error: E) => U }): U;
  unwrap(): never; // throws
  unwrapOr<T>(defaultValue: T): T;
  unwrapOrElse<U>(fn: (error: E) => U): U;
}`;

  const factoryFunctionsCode = `import { Ok, Err } from '@oxog/types';

// Ok<T>(value: T): Ok<T>
// Err<E>(error: E): Err<E>

const success = Ok(42); // Ok<number>
const failure = Err('Something went wrong'); // Err<string>`;

  const resultUtilsCode = `import { Ok, Err, ResultUtils } from '@oxog/types';

// Wrap a function that may throw
const input = '{"valid": true}';
const parsed = ResultUtils.tryCatch(() => JSON.parse(input));

// Wrap a promise
const data = await ResultUtils.fromPromise(fetch('/api'));

// Combine multiple results
const combined = ResultUtils.all([Ok(1), Ok(2), Ok(3)]);
// Ok([1, 2, 3])

// Chain operations with flatMap
const result = Ok(10)
  .flatMap(x => x > 0 ? Ok(x * 2) : Err('negative'))
  .flatMap(x => Ok(x.toString()));
// Ok('20')`;

  const typeGuardsCode = `import { isOk, isErr, isResult, ResultUtils } from '@oxog/types';

// isOk<T>(value: Result<T, unknown>): value is Ok<T>
// isErr<E>(value: Result<unknown, E>): value is Err<E>
// isResult<T, E>(value: unknown): value is Result<T, E>

const result = ResultUtils.tryCatch(() => JSON.parse('{"id": 1}'));

if (isOk(result)) {
  console.log(result.value); // { id: 1 } (TypeScript knows it's Ok)
} else if (isErr(result)) {
  console.error(result.error.message);
}

console.log(isResult(result)); // true
console.log(isResult({ ok: true })); // false`;

  const utilityTypesCode = `import type { Builtin } from '@oxog/types';

// Object manipulation
type ValueOf<T> = T[keyof T];
type RequireKeys<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;
type OptionalKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
type KeysOfType<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T];
type NonNullish<T> = Exclude<T, null | undefined>;
type Mutable<T> = { -readonly [P in keyof T]: T[P] };
type DeepMutable<T> = T extends Builtin
  ? T
  : T extends object
  ? { -readonly [P in keyof T]: DeepMutable<T[P]> }
  : T;

// Array utilities
type Tuple<T, N extends number, R extends T[] = []> = R['length'] extends N
  ? R
  : Tuple<T, N, [T, ...R]>;
type ArrayElement<T extends readonly unknown[]> = T[number];
type LiteralUnion<T extends U, U = string> = T | (U & { _brand?: never });`;

  const utilityExamplesCode = `import type { ValueOf, RequireKeys, Tuple } from '@oxog/types';

// Extract value types from object
const colors = { red: '#ff0000', green: '#00ff00' } as const;
type ColorValue = ValueOf<typeof colors>; // '#ff0000' | '#00ff00'

// Make specific keys required
interface User { id?: string; name?: string; }
type UserWithId = RequireKeys<User, 'id'>; // { id: string; name?: string }

// Fixed-length tuples
type Point2D = Tuple<number, 2>; // [number, number]
type RGB = Tuple<number, 3>; // [number, number, number]`;

  return (
    <div className="container max-w-screen-2xl mx-auto px-4 py-12">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-bold mb-6">API Reference</h1>
        <p className="text-xl text-muted-foreground mb-12">
          Reference for the core @oxog/types exports.
        </p>

        <div className="space-y-12">
          <section>
            <h2 className="text-3xl font-bold mb-4">Result Type</h2>
            <p className="text-muted-foreground mb-4">
              The Result type represents either success (Ok) or failure (Err):
            </p>
            <CodeBlock code={resultTypeCode} language="typescript" />
          </section>

          <section>
            <h2 className="text-3xl font-bold mb-4">Factory Functions</h2>
            <p className="text-muted-foreground mb-4">
              Create Ok and Err instances:
            </p>
            <CodeBlock code={factoryFunctionsCode} language="typescript" />
          </section>

          <section>
            <h2 className="text-3xl font-bold mb-4">ResultUtils</h2>
            <p className="text-muted-foreground mb-4">
              Utility functions for working with Results - wrap throwing functions, promises, and combine multiple results:
            </p>
            <CodeBlock code={resultUtilsCode} language="typescript" />
          </section>

          <section>
            <h2 className="text-3xl font-bold mb-4">Type Guards</h2>
            <p className="text-muted-foreground mb-4">
              Runtime type checking for Result types:
            </p>
            <CodeBlock code={typeGuardsCode} language="typescript" />
          </section>

          <section>
            <h2 className="text-3xl font-bold mb-4">Utility Types</h2>
            <p className="text-muted-foreground mb-4">
              Powerful type utilities for object manipulation, arrays, and more:
            </p>
            <CodeBlock code={utilityTypesCode} language="typescript" />
          </section>

          <section>
            <h2 className="text-3xl font-bold mb-4">Utility Examples</h2>
            <p className="text-muted-foreground mb-4">
              Practical examples of utility types in action:
            </p>
            <CodeBlock code={utilityExamplesCode} language="typescript" />
          </section>
        </div>
      </div>
    </div>
  );
}
