/**
 * @oxog/types - Error brands (internal, not re-exported)
 * @author Ersin Koç
 */

// `Symbol.for` returns the same symbol in every copy of this package (the ESM and
// CommonJS builds, or two installed versions), so the error type guards can recognize
// errors created by another copy, where `instanceof` fails.

/** Brand set on `OxogError.prototype` (inherited by every subclass). */
export const OXOG_ERROR_BRAND: unique symbol = Symbol.for('@oxog/types/OxogError');

/** Brand set on `ValidationError.prototype`. */
export const VALIDATION_ERROR_BRAND: unique symbol = Symbol.for('@oxog/types/ValidationError');

/** Brand set on `PluginError.prototype`. */
export const PLUGIN_ERROR_BRAND: unique symbol = Symbol.for('@oxog/types/PluginError');

/** Marks a class prototype with a brand (non-enumerable, read-only). */
export function brand(prototype: object, key: symbol): void {
  Object.defineProperty(prototype, key, { value: true });
}

/** Whether `value` carries `key` (own or inherited), as set by {@link brand}. */
export function hasBrand(value: unknown, key: symbol): boolean {
  return (
    typeof value === 'object' && value !== null && (value as Record<symbol, unknown>)[key] === true
  );
}
