/**
 * Type tests for the utility types (checked by `npm run typecheck`, which
 * type-checks tests; `expectTypeOf` is a no-op at runtime).
 */
import { describe, it, expectTypeOf } from 'vitest';
import type {
  Branded,
  Brand,
  DeepPartial,
  DeepReadonly,
  DeepRequired,
  DeepMutable,
  MaybePromise,
  AnyFunction,
  AsyncFunction,
  SyncFunction,
  JsonValue,
  JsonObject,
  Prettify,
  StrictOmit,
  StrictPick,
  NonEmptyArray,
  Nullable,
  Optional,
  Unsubscribe,
  ValueOf,
  RequireKeys,
  OptionalKeys,
  KeysOfType,
  NonNullish,
  Mutable,
  Tuple,
  ArrayElement,
  LiteralUnion,
} from '../../src/utils.js';

interface User {
  name: string;
  address: { city: string; zip: string };
}

describe('deep utility types', () => {
  it('DeepPartial makes nested properties optional and keeps leaves', () => {
    expectTypeOf<DeepPartial<User>>().toEqualTypeOf<{
      name?: string;
      address?: { city?: string; zip?: string };
    }>();
    expectTypeOf<DeepPartial<{ at: Date; re: RegExp; fn: () => User }>>().toEqualTypeOf<{
      at?: Date;
      re?: RegExp;
      fn?: () => User;
    }>();
    expectTypeOf<DeepPartial<User[]>>().toEqualTypeOf<(DeepPartial<User> | undefined)[]>();
  });

  it('DeepPartial recurses into Map and Set values, keeping the container type', () => {
    expectTypeOf<DeepPartial<Map<string, User>>>().toEqualTypeOf<Map<string, DeepPartial<User>>>();
    expectTypeOf<DeepPartial<ReadonlyMap<string, User>>>().toEqualTypeOf<
      ReadonlyMap<string, DeepPartial<User>>
    >();
    expectTypeOf<DeepPartial<Set<User>>>().toEqualTypeOf<Set<DeepPartial<User>>>();
    expectTypeOf<DeepPartial<ReadonlySet<User>>>().toEqualTypeOf<ReadonlySet<DeepPartial<User>>>();
    // compatible: full values are still accepted
    expectTypeOf<{ users: Map<string, User>; tags: Set<User> }>().toExtend<
      DeepPartial<{ users: Map<string, User>; tags: Set<User> }>
    >();
    expectTypeOf<Map<string, { address: { city: string } }>>().toExtend<
      DeepPartial<Map<string, User>>
    >();
    // other built-ins stay leaves
    expectTypeOf<DeepPartial<Promise<User>>>().toEqualTypeOf<Promise<User>>();
    expectTypeOf<DeepPartial<WeakMap<object, User>>>().toEqualTypeOf<WeakMap<object, User>>();
  });

  it('DeepReadonly and DeepMutable recurse into Map and Set values', () => {
    expectTypeOf<DeepReadonly<User>>().toEqualTypeOf<{
      readonly name: string;
      readonly address: { readonly city: string; readonly zip: string };
    }>();
    expectTypeOf<DeepReadonly<Map<string, User>>>().toEqualTypeOf<
      Map<string, DeepReadonly<User>>
    >();
    expectTypeOf<DeepReadonly<Set<User>>>().toEqualTypeOf<Set<DeepReadonly<User>>>();
    expectTypeOf<DeepMutable<{ readonly s: ReadonlySet<{ readonly n: string }> }>>().toEqualTypeOf<{
      s: ReadonlySet<{ n: string }>;
    }>();
    expectTypeOf<DeepMutable<DeepReadonly<User>>>().toEqualTypeOf<User>();
  });

  it('DeepRequired removes optional markers and keeps Map/Set as leaves', () => {
    expectTypeOf<DeepRequired<{ a?: { b?: number } }>>().toEqualTypeOf<{ a: { b: number } }>();
    expectTypeOf<DeepRequired<{ m?: Map<string, { n?: string }> }>>().toEqualTypeOf<{
      m: Map<string, { n?: string }>;
    }>();
  });
});

describe('branded types', () => {
  type UserId = Branded<string, 'UserId'>;
  type OrderId = Brand<string, 'OrderId'>;
  it('keeps brands apart and assignable to the base type', () => {
    expectTypeOf<UserId>().toExtend<string>();
    expectTypeOf<string>().not.toExtend<UserId>();
    expectTypeOf<OrderId>().not.toExtend<UserId>();
  });
});

describe('function and JSON types', () => {
  it('describe functions and promises', () => {
    expectTypeOf<MaybePromise<number>>().toEqualTypeOf<number | Promise<number>>();
    expectTypeOf<(a: string, b: number) => void>().toExtend<AnyFunction>();
    expectTypeOf<() => Promise<string>>().toExtend<AsyncFunction<string>>();
    expectTypeOf<() => string>().not.toExtend<AsyncFunction<string>>();
    expectTypeOf<(x: number) => boolean>().toExtend<SyncFunction<boolean>>();
    expectTypeOf<Unsubscribe>().toEqualTypeOf<() => void>();
  });

  it('accept JSON values only', () => {
    expectTypeOf<{ a: [1, 'x', null, { b: true }] }>().toExtend<JsonObject>();
    expectTypeOf<{ a: undefined }>().not.toExtend<JsonObject>();
    expectTypeOf<Date>().not.toExtend<JsonValue>();
    expectTypeOf<() => void>().not.toExtend<JsonValue>();
  });
});

describe('object helpers', () => {
  interface Post {
    id: number;
    title: string;
    body?: string;
    readonly tags: string[];
  }

  it('pick, omit and reshape keys', () => {
    expectTypeOf<StrictOmit<Post, 'body' | 'tags'>>().toEqualTypeOf<{
      id: number;
      title: string;
    }>();
    expectTypeOf<StrictPick<Post, 'id'>>().toEqualTypeOf<{ id: number }>();
    expectTypeOf<Prettify<RequireKeys<Post, 'body'>>>().toEqualTypeOf<{
      id: number;
      title: string;
      readonly tags: string[];
      body: string;
    }>();
    expectTypeOf<Prettify<OptionalKeys<Post, 'title'>>>().toEqualTypeOf<{
      id: number;
      readonly tags: string[];
      body?: string;
      title?: string;
    }>();
    expectTypeOf<KeysOfType<Post, string>>().toEqualTypeOf<'title'>();
    expectTypeOf<ValueOf<{ a: 1; b: 'x' }>>().toEqualTypeOf<1 | 'x'>();
    expectTypeOf<Mutable<Post>>().toEqualTypeOf<{
      id: number;
      title: string;
      body?: string;
      tags: string[];
    }>();
  });

  it('nullability helpers', () => {
    expectTypeOf<Nullable<string>>().toEqualTypeOf<string | null>();
    expectTypeOf<Optional<string>>().toEqualTypeOf<string | undefined>();
    expectTypeOf<NonNullish<string | null | undefined>>().toEqualTypeOf<string>();
  });
});

describe('array and literal helpers', () => {
  it('describe arrays and tuples', () => {
    expectTypeOf<[1]>().toExtend<NonEmptyArray<number>>();
    expectTypeOf<[]>().not.toExtend<NonEmptyArray<number>>();
    expectTypeOf<Tuple<string, 3>>().toEqualTypeOf<[string, string, string]>();
    expectTypeOf<Tuple<number, 0>>().toEqualTypeOf<[]>();
    expectTypeOf<ArrayElement<readonly ('a' | 'b')[]>>().toEqualTypeOf<'a' | 'b'>();
  });

  it('LiteralUnion keeps literal suggestions and accepts any string', () => {
    expectTypeOf<'a'>().toExtend<LiteralUnion<'a' | 'b'>>();
    expectTypeOf<string>().toExtend<LiteralUnion<'a' | 'b'>>();
    expectTypeOf<number>().not.toExtend<LiteralUnion<'a' | 'b'>>();
  });
});
