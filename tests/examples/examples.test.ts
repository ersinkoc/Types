/**
 * Every file in examples/ runs to completion against the source, and stays
 * runnable with Node's type stripping (`node example.ts`). Type checking is
 * `tsc -p tsconfig.examples.json`, part of `npm run typecheck`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import * as nodeModule from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

const examplesDir = resolve(process.cwd(), 'examples');
const examples = readdirSync(examplesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((dir) =>
    readdirSync(join(examplesDir, dir.name))
      .filter((file) => file.endsWith('.ts'))
      .map((file) => join(dir.name, file))
  )
  .sort();

// node:module.stripTypeScriptTypes exists on Node 22.13+ / 23.2+
const strip = (nodeModule as { stripTypeScriptTypes?: (code: string) => string })
  .stripTypeScriptTypes;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('examples/', () => {
  it('has the 15 numbered examples', () => {
    expect(examples).toHaveLength(15);
  });

  it.each(examples)('%s runs without throwing', async (example) => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    await import(pathToFileURL(join(examplesDir, example)).href);
    await vi.runAllTimersAsync();
    expect(log).toHaveBeenCalled();
    expect(exit.mock.calls.filter(([code]) => code !== 0)).toEqual([]);
  });

  it.runIf(strip)('every example uses only syntax Node can strip', () => {
    vi.spyOn(process, 'emitWarning').mockImplementation(() => undefined); // ExperimentalWarning
    for (const example of examples) {
      const code = readFileSync(join(examplesDir, example), 'utf8');
      expect(() => strip?.(code), example).not.toThrow();
    }
  });
});
