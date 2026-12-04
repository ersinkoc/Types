/**
 * @oxog/types - Standardized error classes
 * @author Ersin Koç
 */

import { brand, OXOG_ERROR_BRAND, PLUGIN_ERROR_BRAND, VALIDATION_ERROR_BRAND } from './brand.js';

/**
 * Standard error codes for @oxog ecosystem.
 *
 * These codes provide programmatic ways to identify and handle errors.
 */
export enum ErrorCodes {
  /** Unknown error */
  UNKNOWN = 'UNKNOWN',

  /** Validation error */
  VALIDATION_ERROR = 'VALIDATION_ERROR',

  /** Plugin-related error */
  PLUGIN_ERROR = 'PLUGIN_ERROR',

  /** Resource not found */
  NOT_FOUND = 'NOT_FOUND',

  /** Operation timed out */
  TIMEOUT = 'TIMEOUT',

  /** Dependency error */
  DEPENDENCY_ERROR = 'DEPENDENCY_ERROR',
}

/**
 * Base error class for all @oxog errors.
 *
 * Provides structured error information with code, message, and context.
 * All other @oxog errors inherit from this class.
 *
 * @example
 * ```typescript
 * throw new OxogError(
 *   'Database connection failed',
 *   ErrorCodes.DEPENDENCY_ERROR,
 *   { host: 'localhost', port: 5432 }
 * );
 * ```
 */
export class OxogError extends Error {
  static {
    brand(this.prototype, OXOG_ERROR_BRAND);
  }

  /** Error name */
  public override readonly name: string;

  /**
   * Creates a new OxogError.
   *
   * @param message - Human-readable error message
   * @param code - Error code for programmatic handling
   * @param context - Additional context about the error
   * @param options - Standard error options, e.g. `{ cause }`
   */
  constructor(
    message: string,
    public readonly code: string,
    public readonly context?: Record<string, unknown>,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = 'OxogError';
    Object.setPrototypeOf(this, new.target.prototype);
    // V8-only API; other runtimes (some browsers) do not provide it.
    Error.captureStackTrace?.(this, new.target);
  }
}

/**
 * Error thrown when validation fails.
 *
 * Used for input validation, schema validation, and type checking errors.
 *
 * @example
 * ```typescript
 * throw new ValidationError(
 *   'Invalid email format',
 *   { field: 'email', value: 'not-an-email' }
 * );
 * ```
 */
export class ValidationError extends OxogError {
  static {
    brand(this.prototype, VALIDATION_ERROR_BRAND);
  }

  /** Error name */
  public override readonly name: string;

  /**
   * Creates a new ValidationError.
   *
   * @param message - Human-readable error message
   * @param context - Additional context about the validation failure
   * @param options - Standard error options, e.g. `{ cause }`
   */
  constructor(
    message: string,
    public override readonly context?: Record<string, unknown>,
    options?: { cause?: unknown }
  ) {
    super(message, ErrorCodes.VALIDATION_ERROR, context, options);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, new.target);
  }
}

/**
 * Error thrown when a plugin operation fails.
 *
 * Used for plugin initialization, dependency resolution, and runtime errors
 * specific to plugins.
 *
 * @example
 * ```typescript
 * throw new PluginError(
 *   'Failed to initialize cache plugin',
 *   'cache-plugin',
 *   { reason: 'Redis connection failed' }
 * );
 * ```
 */
export class PluginError extends OxogError {
  static {
    brand(this.prototype, PLUGIN_ERROR_BRAND);
  }

  /** Error name */
  public override readonly name: string;

  /**
   * Creates a new PluginError.
   *
   * @param message - Human-readable error message
   * @param pluginName - Name of the plugin that caused the error
   * @param context - Additional context about the plugin error
   * @param options - Standard error options, e.g. `{ cause }`
   */
  constructor(
    message: string,
    public readonly pluginName: string,
    context?: Record<string, unknown>,
    options?: { cause?: unknown }
  ) {
    super(message, ErrorCodes.PLUGIN_ERROR, { pluginName, ...context }, options);
    this.name = 'PluginError';
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace?.(this, new.target);
  }
}
