/**
 * README examples, verbatim. Every ```typescript block of README.md is
 * reproduced below between `README` markers (imports omitted: they are hoisted
 * to the top of this file) and either run or, for declarations, type-checked
 * against the real exports by `npm run typecheck`. A `// @ts-expect-error`
 * line marks a line the README says does not compile; the drift guard ignores
 * those lines. The drift guard at the bottom fails when a README block changes
 * without this file. This directory is in .prettierignore so the copies stay
 * byte-for-byte comparable.
 */
/* eslint-disable @typescript-eslint/no-unused-vars -- README blocks declare names they never use */
import { describe, it, expect, expectTypeOf, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as api from '../../src/index';
import {
  Ok,
  Err,
  isOk,
  isErr,
  OxogError,
  ValidationError,
  PluginError,
  ErrorCodes,
  isPlugin,
  isValidationError,
} from '../../src/index';
import type {
  Plugin,
  Kernel,
  Result,
  MaybePromise,
  Branded,
  DeepPartial,
  JsonValue,
  NonEmptyArray,
  EventMap,
  EventHandler,
  StrictOmit,
  // Listed in the README's API Reference; importing them proves they exist.
  TypedEventEmitter,
  Brand,
  DeepReadonly,
  DeepRequired,
  DeepMutable,
  AsyncFunction,
  SyncFunction,
  AnyFunction,
  JsonPrimitive,
  JsonArray,
  JsonObject,
  Prettify,
  StrictPick,
  Nullable,
  Optional,
  ValueOf,
  RequireKeys,
  OptionalKeys,
  KeysOfType,
  NonNullish,
  Mutable,
  Tuple,
  ArrayElement,
  LiteralUnion,
  Unsubscribe,
} from '../../src/index';

const readmePath = resolve(process.cwd(), 'README.md');
const thisFile = resolve(process.cwd(), 'tests/readme/readme-examples.test.ts');

type RealPlugin<TContext = unknown> = Plugin<TContext>;
type RealResult<T, E> = Result<T, E>;

function captureLogs(): string[] {
  const logs: string[] = [];
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
  });
  return logs;
}

/** A kernel that records `on` subscriptions so a plugin's handlers can be fired. */
function fakeKernel(): Kernel & { fire(event: string, payload: unknown): void } {
  const handlers = new Map<string, Array<(payload: unknown) => void>>();
  const kernel = {
    use: () => kernel,
    unregister: () => true,
    getPlugin: () => undefined,
    listPlugins: () => [],
    hasPlugin: () => false,
    emit: (event: string, payload?: unknown) => kernel.fire(event, payload),
    on: (event: string, handler: (payload: unknown) => void) => {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
      return () => undefined;
    },
    getContext: () => undefined,
    fire(event: string, payload: unknown) {
      for (const handler of handlers.get(event) ?? []) handler(payload);
    },
  };
  return kernel;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('README examples', () => {
  it('Quick Start', () => {
    const logs = captureLogs();
    let thrown: unknown;
    try {
      // README:begin
      // Example: Using Result type
      function divide(a: number, b: number): Result<number, string> {
        if (b === 0) return Err('Division by zero');
        return Ok(a / b);
      }

      const result = divide(10, 2);
      if (isOk(result)) {
        console.log(result.value); // 5
      }

      // Example: Creating a plugin
      const myPlugin: Plugin = {
        name: 'my-plugin',
        version: '1.0.0',
        install(kernel) {
          kernel.on('event', (payload) => {
            console.log('Event received:', payload);
          });
        },
      };

      // Example: Error handling
      throw new OxogError('Database error', ErrorCodes.DEPENDENCY_ERROR, {
        host: 'localhost',
        port: 5432,
      });
      // README:end
    } catch (error) {
      thrown = error;
    }
    expect(logs).toEqual(['5']);
    expect(thrown).toBeInstanceOf(OxogError);
    expect(thrown).toMatchObject({
      message: 'Database error',
      code: 'DEPENDENCY_ERROR',
      context: { host: 'localhost', port: 5432 },
    });
  });

  it('1. Plugin System: the listed interface is the exported Plugin', () => {
    // README:begin
    interface Plugin<TContext = unknown> {
      readonly name: string;
      readonly version: string;
      readonly dependencies?: readonly string[];
      install(kernel: Kernel<TContext>): void;
      onInit?(context: TContext): MaybePromise<void>;
      onDestroy?(): MaybePromise<void>;
      onError?(error: Error): void;
    }
    // README:end
    expectTypeOf<Plugin>().toEqualTypeOf<RealPlugin>();
    expectTypeOf<Plugin<{ db: string }>>().toEqualTypeOf<RealPlugin<{ db: string }>>();
  });

  it('2. Result Type', () => {
    const logs = captureLogs();
    // README:begin
    type Result<T, E> = Ok<T> | Err<E>;

    function parseInt(value: string): Result<number, string> {
      const num = Number(value);
      if (isNaN(num)) return Err('Not a number');
      return Ok(num);
    }

    const result = parseInt('42').map(n => n * 2);
    if (isOk(result)) {
      console.log(result.value); // 84
    }
    // README:end
    expectTypeOf<Result<number, string>>().toEqualTypeOf<RealResult<number, string>>();
    expect(logs).toEqual(['84']);
    const failed = parseInt('forty-two').map((n) => n * 2);
    expect(isErr(failed) && failed.error).toBe('Not a number');
  });

  it('3. Error Classes', () => {
    // Each statement throws, so only the first one runs here; the others are
    // constructed below with the same arguments.
    const examples = () => {
      // README:begin
      // Base error with code and context
      throw new OxogError('Something went wrong', 'ERR_CODE', { userId: '123' });

      // Validation errors
      throw new ValidationError('Invalid email', { field: 'email', value: 'bad-email' });

      // Plugin errors
      throw new PluginError('Failed to initialize', 'cache-plugin', { reason: 'Redis down' });
      // README:end
    };
    let thrown: unknown;
    try {
      examples();
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(OxogError);
    expect(thrown).toMatchObject({
      message: 'Something went wrong',
      code: 'ERR_CODE',
      context: { userId: '123' },
    });
    const validation = new ValidationError('Invalid email', { field: 'email', value: 'bad-email' });
    expect(validation).toBeInstanceOf(OxogError);
    expect(validation).toMatchObject({
      message: 'Invalid email',
      code: ErrorCodes.VALIDATION_ERROR,
      context: { field: 'email', value: 'bad-email' },
    });
    const plugin = new PluginError('Failed to initialize', 'cache-plugin', { reason: 'Redis down' });
    expect(plugin).toBeInstanceOf(OxogError);
    expect(plugin).toMatchObject({
      code: ErrorCodes.PLUGIN_ERROR,
      pluginName: 'cache-plugin',
      context: { pluginName: 'cache-plugin', reason: 'Redis down' },
    });
  });

  it('4. Type Guards', () => {
    const logs = captureLogs();
    const run = (obj: unknown, error: unknown) => {
      // README:begin
      if (isPlugin(obj)) {
        console.log(obj.name, obj.version); // TypeScript knows it's a Plugin
      }

      if (isValidationError(error)) {
        console.log(error.context?.field); // TypeScript knows it's a ValidationError
      }
      // README:end
      if (isPlugin(obj)) expectTypeOf(obj).toEqualTypeOf<Plugin>();
      if (isValidationError(error)) expectTypeOf(error).toEqualTypeOf<ValidationError>();
    };
    run({ name: 'cache', version: '2.0.0', install() {} }, new ValidationError('bad', { field: 'email' }));
    run({ name: 'cache' }, new OxogError('not a validation error', 'X'));
    expect(logs).toEqual(['cache 2.0.0', 'email']);
  });

  it('5. Branded Types', () => {
    // README:begin
    type UserId = Branded<string, 'UserId'>;
    type OrderId = Branded<string, 'OrderId'>;

    const userId: UserId = 'user_123' as UserId;
    const orderId: OrderId = 'order_456' as OrderId;

    // Type error: Type 'UserId' is not assignable to type 'OrderId'
    // @ts-expect-error -- the README's point: brands do not mix
    const wrong: OrderId = userId;
    // README:end
    expectTypeOf<UserId>().not.toMatchTypeOf<OrderId>();
    expect(userId).toBe('user_123'); // brands are type-only
    expect(orderId).toBe('order_456');
  });

  it('6. Utility Types', () => {
    interface User {
      id: string;
      profile: { name: string; email: string };
    }
    // README:begin
    // Deep utilities
    type PartialUser = DeepPartial<User>;

    // JSON types
    type ApiResponse = JsonValue;

    // MaybePromise for sync/async flexibility
    function getData(): MaybePromise<string> {
      return 'sync'; // or Promise.resolve('async')
    }

    // NonEmptyArray
    const list: NonEmptyArray<number> = [1]; // At least one element
    // README:end
    const partial: PartialUser = { profile: { email: 'a@b.c' } };
    expect(partial.profile?.name).toBeUndefined();
    const response: ApiResponse = { ok: true, items: [1, 'two', null] };
    expect(response).toBeTruthy();
    expect(getData()).toBe('sync');
    expectTypeOf(getData).returns.toEqualTypeOf<string | Promise<string>>();
    expect(list).toEqual([1]);
    // @ts-expect-error -- an empty array is not a NonEmptyArray
    const empty: NonEmptyArray<number> = [];
    expect(empty).toEqual([]);
  });

  it('7. Event System', () => {
    const logs = captureLogs();
    // README:begin
    interface AppEvents extends EventMap {
      'user:login': { userId: string; timestamp: number };
      'error': Error;
    }

    const handler: EventHandler<AppEvents, 'user:login'> = (payload) => {
      console.log(payload.userId, payload.timestamp);
    };
    // README:end
    handler({ userId: 'u1', timestamp: 1700000000000 });
    expect(logs).toEqual(['u1 1700000000000']);
    // @ts-expect-error -- the payload must match the event
    handler({ userId: 'u1' });
  });

  it('Use Cases: Functional Error Handling', () => {
    interface User {
      id: string;
      name: string;
    }
    // README:begin
    function fetchUser(id: string): Result<User, string> {
      if (!id) return Err('ID required');
      return Ok({ id, name: 'John' });
    }
    // README:end
    const found = fetchUser('42');
    expect(isOk(found) && found.value).toEqual({ id: '42', name: 'John' });
    const missing = fetchUser('');
    expect(isErr(missing) && missing.error).toBe('ID required');
  });

  it('Use Cases: Plugin Architecture', () => {
    const logs = captureLogs();
    // README:begin
    const logger: Plugin = {
      name: 'logger',
      version: '1.0.0',
      install(kernel) {
        kernel.on('log', (message) => console.log(message));
      },
    };
    // README:end
    const kernel = fakeKernel();
    logger.install(kernel);
    kernel.emit('log', 'hello from the kernel');
    expect(isPlugin(logger)).toBe(true);
    expect(logs).toEqual(['hello from the kernel']);
  });

  it('Use Cases: Type-Safe APIs (declarations, type-checked)', () => {
    interface User {
      id: UserId;
      name: string;
    }
    // README:begin
    type UserId = Branded<string, 'UserId'>;

    interface UserAPI {
      getUser(id: UserId): Promise<User>;
      createUser(data: StrictOmit<User, 'id'>): Promise<UserId>;
    }
    // README:end
    expectTypeOf<Parameters<UserAPI['createUser']>[0]>().toEqualTypeOf<{ name: string }>();
    expectTypeOf<Parameters<UserAPI['getUser']>[0]>().toEqualTypeOf<UserId>();
    // @ts-expect-error -- a plain string is not a UserId
    expectTypeOf<string>().toMatchTypeOf<Parameters<UserAPI['getUser']>[0]>();
  });

  it('Use Cases: Event-Driven Architecture (declarations, type-checked)', () => {
    // README:begin
    interface AppEvents extends EventMap {
      'user:login': { userId: string };
      'order:placed': { orderId: string; amount: number };
    }
    // README:end
    expectTypeOf<AppEvents['order:placed']>().toEqualTypeOf<{ orderId: string; amount: number }>();
    expectTypeOf<EventHandler<AppEvents, 'user:login'>>().parameter(0).toEqualTypeOf<{
      userId: string;
    }>();
  });
});

describe('README reference sections', () => {
  const readme = readFileSync(readmePath, 'utf8');
  const section = (heading: string) => {
    const start = readme.indexOf(`\n## ${heading}\n`);
    expect(start, heading).toBeGreaterThan(-1);
    const end = readme.indexOf('\n## ', start + heading.length + 4);
    return readme.slice(start, end === -1 ? undefined : end);
  };
  const listed = (text: string) =>
    [...text.matchAll(/^- `(\w+)/gm)].map((m) => m[1] as string);

  it('every API Reference entry is exported (values at runtime, types by the import below)', () => {
    // Type-only exports: each is named in the `import type` at the top of this
    // file, so `npm run typecheck` fails if one is missing.
    const typeExports = new Set(
      `Plugin Kernel Result Ok Err MaybePromise Branded DeepPartial JsonValue NonEmptyArray EventMap
       EventHandler StrictOmit TypedEventEmitter Brand DeepReadonly DeepRequired DeepMutable
       AsyncFunction SyncFunction AnyFunction JsonPrimitive JsonArray JsonObject Prettify StrictPick
       Nullable Optional ValueOf RequireKeys OptionalKeys KeysOfType NonNullish Mutable Tuple
       ArrayElement LiteralUnion Unsubscribe`.split(/\s+/)
    );
    const names = listed(section('API Reference'));
    expect(names.length).toBeGreaterThan(50);
    for (const name of names) {
      expect(name in api || typeExports.has(name), name).toBe(true);
    }
  });

  it('Error Codes lists exactly the ErrorCodes members', () => {
    expect(listed(section('Error Codes'))).toEqual(Object.keys(ErrorCodes));
  });
});

describe('README drift guard', () => {
  it('every README example is reproduced verbatim in this file', () => {
    const readme = readFileSync(readmePath, 'utf8');
    const source = readFileSync(thisFile, 'utf8');
    const normalize = (text: string) =>
      text
        .split('\n')
        .filter((line) => !line.trim().startsWith('import ') && !line.includes('// @ts-expect-error'))
        .join('\n')
        .replace(/\s+/g, ' ')
        .trim();
    const reproduced = [...source.matchAll(/\/\/ README:begin\n([\s\S]*?)\/\/ README:end/g)].map(
      (m) => normalize(m[1] as string)
    );
    const blocks = [...readme.matchAll(/```(?:typescript|ts|tsx|js|javascript)\n([\s\S]*?)```/g)].map(
      (m) => normalize(m[1] as string)
    );
    // No README block is a fragment: every one is reproduced above.
    for (const block of blocks) {
      expect(reproduced, block.slice(0, 60)).toContain(block);
    }
    expect(blocks).toHaveLength(12);
    expect(reproduced).toHaveLength(12);
  });
});
