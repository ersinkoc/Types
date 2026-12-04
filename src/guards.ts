/**
 * @oxog/types - Type guard functions
 * @author Ersin Koç
 */

import type { Plugin, Kernel } from './plugin.js';
import type { Result, Ok, Err } from './result.js';
import { OxogError, ValidationError, PluginError } from './errors.js';
import { hasBrand, OXOG_ERROR_BRAND, PLUGIN_ERROR_BRAND, VALIDATION_ERROR_BRAND } from './brand.js';

/**
 * Type guard for Plugin.
 *
 * Checks if a value is a valid Plugin instance.
 * Note: This cannot verify the specific context type T at runtime.
 *
 * @example
 * ```typescript
 * const plugin = { name: 'test', version: '1.0.0', install: () => {} };
 * if (isPlugin(plugin)) {
 *   console.log(plugin.name); // TypeScript knows it's a Plugin
 * }
 * ```
 */
export function isPlugin<TContext = unknown>(value: unknown): value is Plugin<TContext> {
  if (
    value === null ||
    typeof value !== 'object' ||
    typeof (value as Plugin).name !== 'string' ||
    typeof (value as Plugin).version !== 'string' ||
    typeof (value as Plugin).install !== 'function'
  ) {
    return false;
  }
  // Optional members, when present, must have their declared types.
  const { dependencies } = value as Plugin;
  if (
    dependencies !== undefined &&
    !(Array.isArray(dependencies) && dependencies.every((dep) => typeof dep === 'string'))
  ) {
    return false;
  }
  const hooks = ['onInit', 'onDestroy', 'onError'] as const;
  return hooks.every((hook) => {
    const fn = (value as Record<string, unknown>)[hook];
    return fn === undefined || typeof fn === 'function';
  });
}

/**
 * Type guard for Kernel.
 *
 * Checks if a value is a valid Kernel instance.
 *
 * @example
 * ```typescript
 * const kernel = {
 *   use: (plugin) => kernel,
 *   unregister: () => true,
 *   getPlugin: () => undefined,
 *   listPlugins: () => [],
 *   hasPlugin: () => false,
 *   emit: () => {},
 *   on: () => () => {},
 *   getContext: () => null
 * };
 * if (isKernel(kernel)) {
 *   console.log(kernel.listPlugins()); // TypeScript knows it's a Kernel
 * }
 * ```
 */
export function isKernel<T>(value: unknown): value is Kernel<T> {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as Kernel<T>).use === 'function' &&
    typeof (value as Kernel<T>).unregister === 'function' &&
    typeof (value as Kernel<T>).getPlugin === 'function' &&
    typeof (value as Kernel<T>).listPlugins === 'function' &&
    typeof (value as Kernel<T>).hasPlugin === 'function' &&
    typeof (value as Kernel<T>).emit === 'function' &&
    typeof (value as Kernel<T>).on === 'function' &&
    typeof (value as Kernel<T>).getContext === 'function'
  );
}

/**
 * Type guard for OxogError.
 *
 * Checks if a value is an OxogError instance.
 * Also recognizes errors created by another copy of `@oxog/types` (e.g. the
 * CommonJS build when you use the ESM build), where `instanceof` fails.
 *
 * @example
 * ```typescript
 * const error = new OxogError('Test', 'TEST');
 * if (isOxogError(error)) {
 *   console.log(error.code); // TypeScript knows it's an OxogError
 * }
 * ```
 */
export function isOxogError(value: unknown): value is OxogError {
  return value instanceof OxogError || hasBrand(value, OXOG_ERROR_BRAND);
}

/**
 * Type guard for ValidationError.
 *
 * Checks if a value is a ValidationError instance.
 * Also recognizes errors created by another copy of `@oxog/types` (e.g. the
 * CommonJS build when you use the ESM build), where `instanceof` fails.
 *
 * @example
 * ```typescript
 * const error = new ValidationError('Invalid', { field: 'test' });
 * if (isValidationError(error)) {
 *   console.log(error.context); // TypeScript knows it's a ValidationError
 * }
 * ```
 */
export function isValidationError(value: unknown): value is ValidationError {
  return value instanceof ValidationError || hasBrand(value, VALIDATION_ERROR_BRAND);
}

/**
 * Type guard for PluginError.
 *
 * Checks if a value is a PluginError instance.
 * Also recognizes errors created by another copy of `@oxog/types` (e.g. the
 * CommonJS build when you use the ESM build), where `instanceof` fails.
 *
 * @example
 * ```typescript
 * const error = new PluginError('Plugin failed', 'my-plugin');
 * if (isPluginError(error)) {
 *   console.log(error.pluginName); // TypeScript knows it's a PluginError
 * }
 * ```
 */
export function isPluginError(value: unknown): value is PluginError {
  return value instanceof PluginError || hasBrand(value, PLUGIN_ERROR_BRAND);
}

/**
 * Type guard for Result.
 *
 * Checks if a value is a Result instance (either Ok or Err).
 *
 * @example
 * ```typescript
 * const result = Ok(42);
 * if (isResult(result)) {
 *   // result is Ok<number, unknown>
 * }
 *
 * const err = Err('error');
 * if (isResult(err)) {
 *   // err is Err<unknown, string>
 * }
 * ```
 */
const RESULT_METHODS = [
  'map',
  'flatMap',
  'mapErr',
  'match',
  'unwrap',
  'unwrapOr',
  'unwrapOrElse',
] as const;

export function isResult<T, E>(value: unknown): value is Result<T, E> {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as Result<T, E>).ok === 'boolean' &&
    ('value' in value || 'error' in value) &&
    // A plain `{ ok, value }` record lacks the methods the narrowed type promises.
    RESULT_METHODS.every(
      (method) => typeof (value as Record<string, unknown>)[method] === 'function'
    )
  );
}

/**
 * Type guard for Ok result.
 *
 * Checks if a Result is an Ok (success) instance.
 *
 * @example
 * ```typescript
 * const ok = Ok(42);
 * if (isOk(ok)) {
 *   console.log(ok.value); // TypeScript knows it's Ok
 * }
 * ```
 */
export function isOk<T>(value: Result<T, unknown>): value is Ok<T> {
  return isResult(value) && value.ok === true;
}

/**
 * Type guard for Err result.
 *
 * Checks if a Result is an Err (failure) instance.
 *
 * @example
 * ```typescript
 * const err = Err('error');
 * if (isErr(err)) {
 *   console.log(err.error); // TypeScript knows it's Err
 * }
 * ```
 */
export function isErr<E>(value: Result<unknown, E>): value is Err<E> {
  return isResult(value) && value.ok === false;
}
