import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { OxogError, ValidationError, PluginError, ErrorCodes } from '../../src/errors.js';
import { Ok, Err, ResultUtils } from '../../src/result.js';
import {
  isOxogError,
  isPluginError,
  isPlugin,
  isResult,
  isValidationError,
} from '../../src/guards.js';
import { OXOG_VERSION } from '../../src/constants.js';
import type { EventHandler, TypedEventEmitter } from '../../src/events.js';
import type { Plugin } from '../../src/plugin.js';
import type * as Types from '../../src/index.js';

describe('error cause', () => {
  it('passes the cause through every error class', () => {
    const cause = new Error('root');
    expect(new OxogError('a', ErrorCodes.UNKNOWN, undefined, { cause }).cause).toBe(cause);
    expect(new ValidationError('b', { field: 'x' }, { cause }).cause).toBe(cause);
    const pluginError = new PluginError('c', 'p', { extra: 1 }, { cause });
    expect(pluginError.cause).toBe(cause);
    expect(pluginError.context).toEqual({ pluginName: 'p', extra: 1 });
  });

  it('keeps the error as the cause when unwrapping an Err', () => {
    const original = new Error('boom');
    try {
      Err(original).unwrap();
      expect.unreachable();
    } catch (error) {
      expect((error as Error).cause).toBe(original);
    }
  });
});

describe('runtimes without Error.captureStackTrace', () => {
  it('still constructs errors', () => {
    const descriptor = Object.getOwnPropertyDescriptor(Error, 'captureStackTrace');
    Object.defineProperty(Error, 'captureStackTrace', {
      value: undefined,
      configurable: true,
      writable: true,
    });
    try {
      expect(() => new PluginError('x', 'p')).not.toThrow();
      expect(new ValidationError('y').name).toBe('ValidationError');
    } finally {
      if (descriptor) Object.defineProperty(Error, 'captureStackTrace', descriptor);
    }
  });
});

describe('typing', () => {
  it('accepts plain interfaces as event maps', () => {
    interface AppEvents {
      ready: { at: number };
      stop: undefined;
    }
    const seen: number[] = [];
    const handler: EventHandler<AppEvents, 'ready'> = (payload) => seen.push(payload.at);
    const emitter: Pick<TypedEventEmitter<AppEvents>, 'emit'> = {
      emit: (event, payload) => {
        if (event === 'ready') handler(payload as AppEvents['ready']);
      },
    };
    emitter.emit('ready', { at: 1 });
    // @ts-expect-error - payload must match the event
    emitter.emit('ready', { at: 'late' });
    expect(seen).toEqual([1, 'late']);
  });

  it('accepts context-agnostic plugins in a typed kernel', () => {
    const generic: Plugin = { name: 'generic', version: '1.0.0', install: () => {} };
    const typed: Plugin<{ db: string }> = generic;
    const registry: Array<Plugin<{ db: string }>> = [generic];
    expect([typed, ...registry]).toHaveLength(2);
  });

  it('narrows plugins to a context type', () => {
    const value: unknown = { name: 'p', version: '1.0.0', install: vi.fn() };
    if (isPlugin<{ db: string }>(value)) {
      const plugin: Plugin<{ db: string }> = value;
      expect(plugin.name).toBe('p');
    }
  });
});

describe('OXOG_VERSION', () => {
  it('matches package.json', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
    ) as {
      version: string;
    };
    expect(OXOG_VERSION).toBe(manifest.version);
  });
});

describe('Err#unwrap message', () => {
  it('writes a shared (non-circular) reference in full (was: "[Circular]")', () => {
    const shared = { id: 7 };
    expect(() => Err({ from: shared, to: shared }).unwrap()).toThrow(
      '[OxogTypes] Cannot unwrap Err: {"from":{"id":7},"to":{"id":7}}'
    );
    const cyclic: Record<string, unknown> = { n: 1 };
    cyclic.self = cyclic;
    expect(() => Err(cyclic).unwrap()).toThrow(
      '[OxogTypes] Cannot unwrap Err: {"n":1,"self":"[Circular]"}'
    );
  });
});

describe('ResultUtils with non-Error throws', () => {
  it('keeps the thrown value as cause and describes objects as JSON (was: "[object Object]", value lost)', async () => {
    const thrown = { code: 'E_DB' };
    const sync = ResultUtils.tryCatch(() => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the non-Error throw under test
      throw thrown;
    });
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the non-Error rejection under test
    const async = await ResultUtils.fromPromise(Promise.reject(thrown));
    for (const result of [sync, async]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toBe('{"code":"E_DB"}');
        expect(result.error.cause).toBe(thrown);
      }
    }
  });

  it('does not throw for a null-prototype object (was: TypeError from String())', () => {
    const result = ResultUtils.tryCatch(() => {
      throw Object.create(null);
    });
    expect(result.ok).toBe(false);
  });
});

describe('isResult on plain records', () => {
  it('rejects { ok, value } / { ok, error } objects without Result methods (was: true, then .map threw)', () => {
    expect(isResult({ ok: true, value: 1 })).toBe(false);
    expect(isResult({ ok: false, error: 'e' })).toBe(false);
    expect(isResult({ ok: true, value: 1, map: () => 0 })).toBe(false);
    expect(isResult(Ok(undefined))).toBe(true);
    expect(isResult(Err(undefined))).toBe(true);
  });
});

describe('isPlugin optional members', () => {
  const base = { name: 'p', version: '1.0.0', install: () => {} };

  it('accepts well-typed or absent optional members', () => {
    expect(
      isPlugin({
        ...base,
        dependencies: ['a'],
        onInit: () => {},
        onDestroy: () => {},
        onError: () => {},
      })
    ).toBe(true);
    expect(isPlugin({ ...base, dependencies: undefined, onInit: undefined })).toBe(true);
  });

  it('rejects mistyped dependencies and hooks (was: true)', () => {
    expect(isPlugin({ ...base, dependencies: 'logger' })).toBe(false);
    expect(isPlugin({ ...base, dependencies: ['a', 1] })).toBe(false);
    expect(isPlugin({ ...base, onInit: true })).toBe(false);
    expect(isPlugin({ ...base, onError: {} })).toBe(false);
  });
});

describe('Result messages for unserializable values', () => {
  const hostile = (): object => {
    const value = Object.create(null) as object;
    Object.defineProperty(value, 'x', {
      enumerable: true,
      get() {
        throw new Error('getter');
      },
    });
    return value;
  };

  it('tryCatch returns Err when JSON and String() both throw (was: TypeError escaped)', () => {
    const thrown = hostile();
    const result = ResultUtils.tryCatch(() => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the non-Error throw under test
      throw thrown;
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toBe('[object Object]');
      expect(result.error.cause).toBe(thrown);
    }
    expect(() => Err(thrown).unwrap()).toThrow('[OxogTypes] Cannot unwrap Err: [object Object]');
  });

  it('never produces an empty message when toJSON returns undefined (was: "")', () => {
    const result = ResultUtils.tryCatch(() => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- the non-Error throw under test
      throw { toJSON: () => undefined };
    });
    expect(!result.ok && result.error.message).toBe('[object Object]');
  });
});

describe('error guards across copies of the package', () => {
  // The ESM and CommonJS builds loaded in one process each define their own error
  // classes; a fresh module registry gives the same situation with the source.
  async function loadOtherCopy(): Promise<typeof Types> {
    vi.resetModules();
    const other = await import('../../src/index.js');
    expect(other.OxogError).not.toBe(OxogError);
    return other;
  }

  it('recognizes errors created by the other copy', async () => {
    const other = await loadOtherCopy();
    const validation = new other.ValidationError('bad', { field: 'x' });
    const plugin = new other.PluginError('failed', 'p');
    const base = new other.OxogError('boom', ErrorCodes.UNKNOWN);

    // instanceof still compares class identity
    expect(validation instanceof ValidationError).toBe(false);

    expect(isOxogError(validation)).toBe(true);
    expect(isOxogError(plugin)).toBe(true);
    expect(isOxogError(base)).toBe(true);
    expect(isValidationError(validation)).toBe(true);
    expect(isPluginError(plugin)).toBe(true);
    expect(other.isOxogError(new ValidationError('x'))).toBe(true);
    expect(other.isValidationError(new ValidationError('x'))).toBe(true);
    expect(other.isPluginError(new PluginError('x', 'p'))).toBe(true);
  });

  it('keeps the class relationships and rejects everything else', async () => {
    const other = await loadOtherCopy();
    expect(isValidationError(new other.PluginError('x', 'p'))).toBe(false);
    expect(isPluginError(new other.ValidationError('x'))).toBe(false);
    expect(isValidationError(new other.OxogError('x', 'C'))).toBe(false);
    expect(isPluginError(new other.OxogError('x', 'C'))).toBe(false);
    for (const value of [
      new Error('x'),
      { code: 'C', name: 'OxogError' },
      null,
      undefined,
      'OxogError',
      1,
    ]) {
      expect(isOxogError(value)).toBe(false);
      expect(isValidationError(value)).toBe(false);
      expect(isPluginError(value)).toBe(false);
    }
  });

  it('adds no enumerable or serialized properties to errors', () => {
    const error = new ValidationError('bad', { field: 'x' });
    expect(Object.keys(error).sort()).toEqual(['code', 'context', 'name']);
    expect(Object.getOwnPropertySymbols(error)).toEqual([]);
    expect(JSON.parse(JSON.stringify(error))).toEqual({
      name: 'ValidationError',
      code: 'VALIDATION_ERROR',
      context: { field: 'x' },
    });
  });
});
