import type { API } from 'jscodeshift';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import transform from '../v0-to-v1.ts';

function readFixture(fileName: string) {
  return readFileSync(join(__dirname, '../testfixtures/v0-to-v1', fileName), 'utf8');
}

function migrate(path: string, source: string, report = vi.fn()) {
  return transform({ path, source }, { report } as unknown as API);
}

function migrateFrom(version: string, path: string, source: string, report = vi.fn()) {
  return transform({ path, source }, { report } as unknown as API, { from: version });
}

describe('v0-to-v1 — rewrites', () => {
  it('destructures the [value, actions] returns of the state hooks', () => {
    const report = vi.fn();
    const expected = readFixture('state-hooks.output.tsx');

    const output = migrate('state-hooks.tsx', readFixture('state-hooks.input.tsx'), report);
    const secondRun = migrate('state-hooks.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('passes the callback and delay of useInterval and useTimeout as one options object, resolving names where they are declared', () => {
    const report = vi.fn();
    const expected = readFixture('timer-hooks.output.tsx');

    const output = migrate('timer-hooks.tsx', readFixture('timer-hooks.input.tsx'), report);
    const secondRun = migrate('timer-hooks.tsx', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 34: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
      'line 35: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('renames the options and props, and replaces edges with leading and trailing', () => {
    const report = vi.fn();
    const expected = readFixture('option-renames.output.tsx');

    const output = migrate('option-renames.tsx', readFixture('option-renames.input.tsx'), report);
    const secondRun = migrate('option-renames.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('moves the callback, delay or comparer that v1 names into the options object', () => {
    const report = vi.fn();
    const expected = readFixture('argument-options.output.tsx');

    const output = migrate('argument-options.tsx', readFixture('argument-options.input.tsx'), report);
    const secondRun = migrate('argument-options.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('keeps the v0 behavior of calls that v1 runs less often or rejects', () => {
    const report = vi.fn();
    const expected = readFixture('behavior.output.tsx');

    const output = migrateFrom('0.0.42', 'behavior.tsx', readFixture('behavior.input.tsx'), report);
    const secondRun = migrateFrom('0.0.42', 'behavior.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('follows aliases, namespaces and require, and skips other sources and shadowing names', () => {
    const report = vi.fn();
    const expected = readFixture('imports.output.tsx');

    const output = migrate('imports.tsx', readFixture('imports.input.tsx'), report);
    const secondRun = migrate('imports.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('treats a name declared in a nested block as local only inside that block', () => {
    const report = vi.fn();
    const input = [
      `import { useInterval, useTimeout } from 'react-simplikit';`,
      `const wait = 1000;`,
      `{`,
      `  const useTimeout = schedule;`,
      `  const pause = 1000;`,
      `  useTimeout(close, pause);`,
      `}`,
      `export function Panel({ ready }: { ready: boolean }) {`,
      `  if (ready) {`,
      `    const useTimeout = schedule;`,
      `    const wait = { delay: 1000 };`,
      `    const delay = 1000;`,
      `    useTimeout(close, wait, delay);`,
      `  }`,
      `  useTimeout(close, 300);`,
      `  useInterval(poll, wait);`,
      `  useInterval(poll, pause);`,
      `  useInterval(poll, delay);`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('block-scope.tsx', input, report);

    expect(output).toBe(
      input
        .replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })')
        .replace('useInterval(poll, wait)', 'useInterval({ onTick: poll, delayMs: wait })')
    );
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 17: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
      'line 18: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('treats a var declared in a nested block as local to the whole function', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `export function Panel(ready: boolean) {`,
      `  if (ready) {`,
      `    var useTimeout = schedule;`,
      `  }`,
      `  useTimeout(close, 300);`,
      `}`,
      `useTimeout(close, 500);`,
      ``,
    ].join('\n');

    const output = migrate('var-scope.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 500)', 'useTimeout({ onTimeout: close, delayMs: 500 })'));
  });

  it('treats the name of a function expression as local to its body', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `export const retry = function useTimeout(fn: () => void, ms: number) {`,
      `  useTimeout(fn, ms - 100);`,
      `};`,
      `useTimeout(close, 500);`,
      ``,
    ].join('\n');

    const output = migrate('function-name.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 500)', 'useTimeout({ onTimeout: close, delayMs: 500 })'));
  });

  it('follows a require inside a function without touching an outer name it shadows', () => {
    const input = [
      `const useTimeout = schedule;`,
      `function lazy() {`,
      `  const { useTimeout } = require('react-simplikit');`,
      `  useTimeout(close, 100);`,
      `}`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('nested-require.js', input);

    expect(output).toBe(input.replace('useTimeout(close, 100)', 'useTimeout({ onTimeout: close, delayMs: 100 })'));
  });

  it('migrates around a catch that binds no error', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `try {`,
      `  risky();`,
      `} catch {`,
      `  const useTimeout = schedule;`,
      `  useTimeout(close, 100);`,
      `  fallback();`,
      `}`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('bare-catch.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });

  it('gives each require its own hook when two functions reuse one local name', () => {
    const input = [
      `function first() {`,
      `  const { useTimeout: schedule } = require('react-simplikit');`,
      `  schedule(close, 100);`,
      `}`,
      `function second() {`,
      `  const { useInterval: schedule } = require('react-simplikit');`,
      `  schedule(poll, 1000);`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('shared-alias.js', input);

    expect(output).toBe(
      input
        .replace('schedule(close, 100)', 'schedule({ onTimeout: close, delayMs: 100 })')
        .replace('schedule(poll, 1000)', 'schedule({ onTick: poll, delayMs: 1000 })')
    );
  });

  it('leaves an option named like a built-in object member', () => {
    const input = `import { useAvoidKeyboard } from 'react-simplikit';\nuseAvoidKeyboard({ constructor: 1, transitionDuration: 300 });\n`;

    const output = migrate('builtin-key.ts', input);

    expect(output).toBe(input.replace('transitionDuration', 'transitionDurationMs'));
  });

  it('reads angle-bracket type assertions in a .ts file', () => {
    const report = vi.fn();
    const expected = readFixture('type-assertion.output.ts');

    const output = migrate('type-assertion.ts', readFixture('type-assertion.input.ts'), report);
    const secondRun = migrate('type-assertion.ts', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('keeps the v0 interface of custom hooks and components that wrap a changed API', () => {
    const report = vi.fn();
    const expected = readFixture('wrappers.output.tsx');

    const output = migrate('wrappers.tsx', readFixture('wrappers.input.tsx'), report);
    const secondRun = migrate('wrappers.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('moves mocks of changed APIs to the v1 shape and leaves mocks of unchanged ones', () => {
    const report = vi.fn();
    const expected = readFixture('mocks.output.tsx');

    const output = migrate('mocks.tsx', readFixture('mocks.input.tsx'), report);
    const secondRun = migrate('mocks.tsx', expected, report);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('keeps CRLF line endings when it rebuilds a returned tuple', () => {
    const input = `import { useBooleanState } from 'react-simplikit';\r\nfunction useOpen() {\r\n  return useBooleanState();\r\n}\r\n`;

    const output = migrate('returned-tuple.ts', input);

    expect(output).toBe(
      `import { useBooleanState } from 'react-simplikit';\r\nfunction useOpen() {\r\n  const [value, { setTrue, setFalse, toggle }] = useBooleanState();\r\n  return [value, setTrue, setFalse, toggle] as const;\r\n}\r\n`
    );
  });

  it('rebuilds a returned tuple without `as const` in JavaScript', () => {
    const input = `import { useBooleanState } from 'react-simplikit';\nfunction useOpen() {\n  return useBooleanState()\n}\n`;

    const output = migrate('returned-tuple.js', input);

    expect(output).toBe(
      input.replace(
        'return useBooleanState()',
        'const [value, { setTrue, setFalse, toggle }] = useBooleanState();\n  return [value, setTrue, setFalse, toggle];'
      )
    );
  });

  it('keeps CRLF line endings in a multi-line options object', () => {
    const input = `import { useInterval } from 'react-simplikit';\r\nuseInterval(poll, {\r\n  delay: 1000,\r\n});\r\n`;

    const output = migrate('crlf.ts', input);

    expect(output).toBe(
      `import { useInterval } from 'react-simplikit';\r\nuseInterval({\r\n  onTick: poll,\r\n  delayMs: 1000,\r\n});\r\n`
    );
  });

  it('rebuilds the tuple of an arrow function whose body starts on the next line', () => {
    const input = [
      `import { useBooleanState } from 'react-simplikit';`,
      `export const useOpen = () =>`,
      `  useBooleanState();`,
      ``,
    ].join('\n');

    const output = migrate('arrow-body.ts', input);

    expect(output).toBe(
      [
        `import { useBooleanState } from 'react-simplikit';`,
        `export const useOpen = () =>`,
        `  {`,
        `  const [value, { setTrue, setFalse, toggle }] = useBooleanState();`,
        `  return [value, setTrue, setFalse, toggle] as const;`,
        `};`,
        ``,
      ].join('\n')
    );
  });

  it('rewrites a spread prop when any type in the file gives a prop of that name a timeThreshold', () => {
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `type ChartProps = { area: string };`,
      `type BannerProps = { area: ComponentProps<typeof ImpressionArea> };`,
      `export const Banner = ({ area }: BannerProps) => <ImpressionArea {...area} />;`,
      ``,
    ].join('\n');

    const output = migrate('spread-area.tsx', input);

    expect(output).toBe(
      input.replace(
        '<ImpressionArea {...area} />',
        '<ImpressionArea timeThresholdMs={area?.timeThreshold} {...area} {...{ timeThreshold: undefined }} />'
      )
    );
  });

  it('wraps the value type argument in a Flow file', () => {
    const input = [
      `// @flow`,
      `import { useDebouncedCallback } from 'react-simplikit';`,
      `type Exact = {| id: string |};`,
      `useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 });`,
      ``,
    ].join('\n');

    const output = migrate('flow.js', input);

    expect(output).toBe(
      input.replace(
        'useDebouncedCallback<string>({ onChange: search, timeThreshold: 300 })',
        'useDebouncedCallback<(value: string) => void>({ callback: search, debounceMs: 300 })'
      )
    );
  });

  it('renames the options of a Flow call with empty type arguments', () => {
    const input = [
      `// @flow`,
      `import { useDebouncedCallback } from 'react-simplikit';`,
      `type Exact = {| id: string |};`,
      `useDebouncedCallback<>({ onChange: search, timeThreshold: 300 });`,
      ``,
    ].join('\n');

    const output = migrate('empty-type-arguments.js', input);

    expect(output).toBe(input.replace('onChange: search, timeThreshold: 300', 'callback: search, debounceMs: 300'));
  });

  it('migrates the return value of a call whose arguments are spread', () => {
    const report = vi.fn();
    const input = [
      `import { useBooleanState, useCounter, useStorageState } from 'react-simplikit';`,
      `const [open, show, hide] = useBooleanState(...flags);`,
      `const [saved, save] = useStorageState(...storage);`,
      `const { count, increment } = useCounter(...bounds);`,
      ``,
    ].join('\n');

    const output = migrate('spread-return.ts', input, report);

    expect(output).toBe(
      [
        `import { useBooleanState, useCounter, useStorageState } from 'react-simplikit';`,
        `const [open, { setTrue: show, setFalse: hide }] = useBooleanState(...flags);`,
        `const [saved, { setValue: save }] = useStorageState(...storage);`,
        `const [count, { increment }] = useCounter(...bounds);`,
        ``,
      ].join('\n')
    );
    expect(report).not.toHaveBeenCalled();
  });

  it('follows the import past a static block that only reads a key of the same name', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `class Panel {`,
      `  static {`,
      `    const { useTimeout: schedule } = timers;`,
      `    useTimeout(close, 300);`,
      `  }`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('static-block-key.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });
});

describe('v0-to-v1 — manual review', () => {
  it('reports what it cannot rewrite safely and migrates the rest', () => {
    const report = vi.fn();
    const expected = readFixture('manual-review.output.tsx');

    const output = migrate('manual-review.tsx', readFixture('manual-review.input.tsx'), report);
    const secondRun = migrate('manual-review.tsx', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 47: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.',
      'line 49: `import ... = require()` is not followed. Migrate the calls made through it by hand.',
      'line 51: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 55: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 10: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 11: useStorageState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 12: useBooleanState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 13: useStorageState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 14: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 15: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 16: useCounter now returns [count, actions]. Update the code reading its return value by hand.',
      'line 17: useCounter now returns [count, actions]. Rewrite this destructuring by hand.',
      'line 18: useCounter now returns [count, actions]. Rewrite this destructuring by hand.',
      'line 21: useInterval: spread arguments are not migrated. Update this call by hand.',
      'line 22: useDoubleClick: the options are not an object literal, so they were not migrated. Change click to onClick, doubleClick to onDoubleClick, delay to delayMs by hand.',
      'line 23: useDoubleClick: keys inside this spread are not migrated. Check them by hand.',
      'line 24: useDoubleClick: computed keys are not migrated. Check this one by hand.',
      'line 26: useThrottle: the options are not an object literal, so they were not migrated. Change edges to leading and trailing by hand.',
      "line 27: useThrottledCallback: `edges` is not a plain array of 'leading' and 'trailing' strings. Replace it with `leading` and `trailing` by hand.",
      'line 29: useTimeout: a comment or parentheses sit between the arguments. Rewrite the call as useTimeout({ ... }) by hand.',
      'line 30: useInterval: a comment or parentheses sit between the arguments. Rewrite the call as useInterval({ ... }) by hand.',
      'line 31: useInterval: a comment or parentheses sit between the arguments. Rewrite the call as useInterval({ ... }) by hand.',
      'line 32: useTimeout: a comment or parentheses sit between the arguments. Rewrite the call as useTimeout({ ... }) by hand.',
      'line 34: useCounter: in v1 this rest element no longer holds count. Rewrite this destructuring by hand.',
      'line 35: subscribeKeyboardHeight now calls back right after subscribing. Pass `immediate: false` to keep the v0 behavior.',
      'line 36: useInterval: the options object sits inside parentheses or a type assertion. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
      'line 37: useBooleanState now returns [value, actions]. This destructuring holds a comment, so rewrite it by hand.',
      'line 38: useCounter now returns [count, actions]. This destructuring holds a comment, so rewrite it by hand.',
      "line 42: useThrottle: `edges` is not a plain array of 'leading' and 'trailing' strings. Replace it with `leading` and `trailing` by hand.",
    ]);
  });

  it('reports a useInterval options object behind an as assertion without parentheses', () => {
    const report = vi.fn();
    const input = `import { useInterval } from 'react-simplikit';\nuseInterval(poll, { delay: 1000 } as IntervalOptions);\n`;

    const output = migrate('as-options.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useInterval: the options object sits inside parentheses or a type assertion. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('reports a useLongPress call whose options are not an object literal', () => {
    const report = vi.fn();
    const input = [
      `import { useLongPress } from 'react-simplikit';`,
      `useLongPress(open, pressOptions);`,
      `useLongPress(open, { delay: 800 } as Options);`,
      ``,
    ].join('\n');

    const output = migrate('press-options.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useLongPress: the options are not an object literal, so this call was not migrated. Move onLongPress into the options object and change delay to delayMs by hand.',
      'line 3: useLongPress: the options are not an object literal, so this call was not migrated. Move onLongPress into the options object and change delay to delayMs by hand.',
    ]);
  });

  it('reports arguments that have a comment between them', () => {
    const report = vi.fn();
    const input = [
      `import { useDebouncedValue, useLongPress } from 'react-simplikit';`,
      `useDebouncedValue(query, 300 /* ms */, { leading: true });`,
      `useLongPress(open /* hold */, { delay: 800 });`,
      ``,
    ].join('\n');

    const output = migrate('commented-arguments.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useDebouncedValue: a comment or parentheses sit between the arguments. Move debounceMs into the options object by hand.',
      'line 3: useLongPress: a comment or parentheses sit between the arguments. Move onLongPress into the options object and change delay to delayMs by hand.',
    ]);
  });

  it('reports a useInterval delay declared with let, since it may be given an options object later', () => {
    const report = vi.fn();
    const input = `import { useInterval } from 'react-simplikit';\nlet wait = 1000;\nuseInterval(poll, wait);\n`;

    const output = migrate('let-delay.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 3: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('reports a mock that names the package with import(), even spread over lines', () => {
    const report = vi.fn();
    const input = `vi.mock(\n  import(\n    'react-simplikit'\n  ),\n  () => ({ useCounter: vi.fn() })\n);\n`;

    const output = migrate('multiline-mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a default export of the namespace import', () => {
    const report = vi.fn();
    const input = `import * as simplikit from 'react-simplikit';\nexport default simplikit;\n`;

    const output = migrate('default-namespace.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
    ]);
  });

  it('reports a default export of a changed API read from the namespace import', () => {
    const report = vi.fn();
    const input = `import * as simplikit from 'react-simplikit';\nexport default simplikit.useTimeout;\n`;

    const output = migrate('default-member.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
    ]);
  });

  it('reports an export assignment of a changed API', () => {
    const report = vi.fn();
    const input = `import { useTimeout } from 'react-simplikit';\nexport = useTimeout;\n`;

    const output = migrate('export-assignment.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
    ]);
  });

  it('reports re-exports of changed APIs, including a local export of an imported name', () => {
    const report = vi.fn();
    const input = readFixture('reexport.input.ts');

    const output = migrate('reexport.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 7: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 8: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 13: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 6: This file re-exports all of react-simplikit. Files importing from here are not migrated; update those by hand.',
    ]);
  });

  it('asks to run mobile-to-root first when the file still imports @react-simplikit/mobile', () => {
    const report = vi.fn();
    const input = `import { useInterval } from 'react-simplikit';\nimport { useAvoidKeyboard } from '@react-simplikit/mobile';\n`;

    const output = migrate('mobile.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.',
    ]);
  });

  it('reports a useCounter destructuring that reads count twice', () => {
    const report = vi.fn();
    const input = [
      `import { useCounter } from 'react-simplikit';`,
      `const { count, count: total, increment } = useCounter();`,
      `console.log(count, total);`,
      ``,
    ].join('\n');

    const output = migrate('double-count.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useCounter now returns [count, actions]. Rewrite this destructuring by hand.',
    ]);
  });

  it('reports a useCounter call that a custom hook returns', () => {
    const report = vi.fn();
    const input = [
      `import { useCounter } from 'react-simplikit';`,
      `export const useStep = () => useCounter(1);`,
      ``,
    ].join('\n');

    const output = migrate('returned-counter.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useCounter now returns [value, actions]. Update the code reading its return value by hand.',
    ]);
  });

  it('asks to run mobile-to-root first when the file re-exports @react-simplikit/mobile', () => {
    const report = vi.fn();
    const input = [
      `export * from '@react-simplikit/mobile';`,
      `export { useAvoidKeyboard } from '@react-simplikit/mobile';`,
      ``,
    ].join('\n');

    const output = migrate('mobile-reexport.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.',
      'line 2: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.',
    ]);
  });

  it('reports the jest and vitest calls that swap the package for a mock', () => {
    const report = vi.fn();
    const input = [
      `jest.setMock('react-simplikit', { useCounter: jest.fn() });`,
      `const automock = jest.createMockFromModule('react-simplikit');`,
      `const required = jest.requireMock('react-simplikit');`,
      `const imported = await vi.importMock('react-simplikit');`,
      ``,
    ].join('\n');

    const output = migrate('set-mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 3: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 4: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a changed API that is passed around instead of called', () => {
    const report = vi.fn();
    const input = [
      `import * as simplikit from 'react-simplikit';`,
      `import { ImpressionArea, useCounter, useTimeout } from 'react-simplikit';`,
      `export const useMyCounter = useCounter;`,
      `export const hooks = { useCounter };`,
      `const alias = useTimeout;`,
      `alias(close, 100);`,
      `[close].map(useTimeout);`,
      `module.exports = { useTimeout };`,
      `const Styled = styled(ImpressionArea);`,
      `const schedule = simplikit.useTimeout;`,
      `type Counter = ReturnType<typeof useCounter>;`,
      `const named = { useTimeout: 1 }.useTimeout;`,
      `(useTimeout as Schedule)(close, 100);`,
      ``,
    ].join('\n');

    const output = migrate('value-use.tsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 3: useCounter is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 4: useCounter is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 5: useTimeout is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 7: useTimeout is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 8: useTimeout is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 13: useTimeout is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 10: useTimeout is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
    ]);
  });

  it('reports returned tuples it cannot rebuild in place', () => {
    const report = vi.fn();
    const input = [
      `import { useStorageState } from 'react-simplikit';`,
      `export function useSaved(value: string) {`,
      `  return useStorageState(value);`,
      `}`,
      `export function useTyped(): SavedTuple {`,
      `  return useStorageState('key');`,
      `}`,
      `export function useCommented() {`,
      `  return /* saved */ useStorageState('key');`,
      `}`,
      `export const useWrapped = () => (useStorageState('key'));`,
      `export function useBranch() {`,
      `  if (enabled) return useStorageState('key');`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('returned-tuple.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 3: useStorageState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 6: useStorageState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 9: useStorageState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 11: useStorageState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 13: useStorageState now returns [value, actions]. Update the code reading its return value by hand.',
    ]);
  });

  it('reports an imported or defaulted useInterval delay in JavaScript, where no type checker catches a wrong guess', () => {
    const report = vi.fn();
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `import { SECOND } from './time';`,
      `useInterval(poll, SECOND);`,
      `const usePolling = ({ interval = 1000 }) => useInterval(poll, interval);`,
      ``,
    ].join('\n');

    const output = migrate('delay.js', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 3: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
      'line 4: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('reports a useInterval delay destructured from an untyped parameter', () => {
    const report = vi.fn();
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `export const usePolling = ({ interval }) => useInterval(poll, interval);`,
      ``,
    ].join('\n');

    const output = migrate('delay.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('reports a useInterval delay destructured from a parameter whose type is only named', () => {
    const report = vi.fn();
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `export const usePolling = ({ interval }: PollingProps) => useInterval(poll, interval);`,
      ``,
    ].join('\n');

    const output = migrate('delay.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
    ]);
  });

  it('reports ImpressionArea spreads whose type shows no timeThreshold', () => {
    const report = vi.fn();
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `type AreaProps = ComponentProps<typeof ImpressionArea>;`,
      `interface TitleProps { title: string }`,
      `export const Titled = ({ title, ...rest }: TitleProps) => <ImpressionArea {...rest} />;`,
      `export const Omitted = (props: Omit<AreaProps, 'timeThreshold'>) => <ImpressionArea {...props} />;`,
      `export const Picked = (props: Pick<AreaProps, 'children'>) => <ImpressionArea {...props} />;`,
      `export const Indexed = ({ ...rest }: { onShow: AreaProps['onImpressionStart'] }) => <ImpressionArea {...rest} />;`,
      `export const Nested = ({ ...rest }: { area: AreaProps }) => <ImpressionArea {...rest} />;`,
      ``,
    ].join('\n');

    const output = migrate('spread-area.tsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 5: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 6: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 7: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 8: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
    ]);
  });

  it('reports ImpressionArea spreads whose type it cannot follow', () => {
    const report = vi.fn();
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `type AreaProps = ComponentProps<typeof ImpressionArea>;`,
      `type Keys = 'timeThreshold';`,
      `type Boxed<T> = { area?: T };`,
      `interface LoopProps extends Partial<LoopProps> { title: string }`,
      `export const Untyped = props => <ImpressionArea {...props} />;`,
      `export const Loose = (props: any) => <ImpressionArea {...props} />;`,
      `export const Called = () => <ImpressionArea {...getProps()} />;`,
      `export const Imported = ({ ...rest }: DivProps) => <ImpressionArea {...rest} />;`,
      `export const Aliased = (props: Omit<AreaProps, Keys>) => <ImpressionArea {...props} />;`,
      `export const Box = ({ area, ...rest }: Boxed<AreaProps>) => <ImpressionArea {...rest} />;`,
      `export const Loop = ({ title, ...rest }: LoopProps) => <ImpressionArea {...rest} />;`,
      ``,
    ].join('\n');

    const output = migrate('spread-area.tsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 6: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 7: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 8: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 9: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 10: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 11: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 12: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
    ]);
  });

  it('reports ImpressionArea spreads when only some of the union or more than one spread may hold a timeThreshold', () => {
    const report = vi.fn();
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `type AreaProps = ComponentProps<typeof ImpressionArea>;`,
      `type Either = { kind: 'a'; timeThreshold?: number } | { kind: 'b' };`,
      `export const One = ({ kind, ...rest }: Either) => <ImpressionArea {...rest} />;`,
      `export const Both = ({ area, ...rest }: AreaProps & { area: AreaProps }) => <ImpressionArea {...area} {...rest} />;`,
      ``,
    ].join('\n');

    const output = migrate('spread-area.tsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 5: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
      'line 5: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
    ]);
  });

  it('renames a timeThreshold set before a spread and reports the spread that may replace it', () => {
    const report = vi.fn();
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `type AreaProps = ComponentProps<typeof ImpressionArea>;`,
      `export const Before = (props: AreaProps) => <ImpressionArea timeThreshold={100} {...props} />;`,
      ``,
    ].join('\n');

    const output = migrate('spread-area.tsx', input, report);

    expect(output).toBe(input.replace('timeThreshold={100}', 'timeThresholdMs={100}'));
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 3: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
    ]);
  });

  it('reports a styled ImpressionArea that is exported, passed around or not named', () => {
    const report = vi.fn();
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `export const Exported = styled(ImpressionArea)({ height: 10 });`,
      `const Passed = styled(ImpressionArea)({ height: 10 });`,
      `register(Passed);`,
      `register(styled(ImpressionArea)({ height: 10 }));`,
      `const Attrs = styled(ImpressionArea).attrs({ timeThreshold: 100 })({ height: 10 });`,
      ``,
    ].join('\n');

    const output = migrate('styled-area.tsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: ImpressionArea is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 3: ImpressionArea is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 5: ImpressionArea is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
      'line 6: ImpressionArea is used as a value here. Code that calls or renders it through this value is not migrated; update it by hand.',
    ]);
  });

  it('reports a mocked state hook that does not show the tuple it returns', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ useStorageState: vi.fn() }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: mocks.useStorageState }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => tuple }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => { log(); } }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => { return; } }));`,
      ``,
    ].join('\n');

    const output = migrate('mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 3: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 4: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 5: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a mocked state hook whose return value it cannot rebuild', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ useCounter: () => ({ count: 1 }) }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: (): SavedTuple => ['a', set] }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => [...tuple] }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => [1, set, refresh, extra] }));`,
      `vi.mock('react-simplikit', () => ({ useStorageState: () => [1, /* setter */ set] }));`,
      ``,
    ].join('\n');

    const output = migrate('mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 3: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 4: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 5: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a mock that reads the arguments in their v0 shape', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ useDoubleClick: ({ click }) => click }));`,
      `vi.mock('react-simplikit', () => ({ useDoubleClick: ({ ...rest }) => rest.click }));`,
      `vi.mock('react-simplikit', () => ({ useTimeout: callback => callback() }));`,
      `vi.mock('react-simplikit', () => ({ useThrottle: (...args) => args[0] }));`,
      `vi.mock('react-simplikit', () => ({ usePreservedCallback: callback => callback, useTimeout: run => run() }));`,
      ``,
    ].join('\n');

    const output = migrate('mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 3: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 4: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 5: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a usePreservedCallback mock whose callback has a default value', () => {
    const report = vi.fn();
    const input = `vi.mock('react-simplikit', () => ({ usePreservedCallback: (callback = noop) => callback }));\n`;

    const output = migrate('mock.test.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports a mock factory that does not name the APIs it mocks', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ ...mocks }));`,
      `vi.mock('react-simplikit', () => ({ ...mocks.simplikit }));`,
      `vi.mock('react-simplikit', () => ({ [name]: vi.fn() }));`,
      `vi.mock('react-simplikit', () => mocks);`,
      `vi.mock('react-simplikit', createMock);`,
      ``,
    ].join('\n');

    const output = migrate('mock.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 3: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 4: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 5: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });

  it('reports edges written as a method or as a list with a hole', () => {
    const report = vi.fn();
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `const useMethod = run => useThrottle(run, 100, { edges() {} });`,
      `const useHole = run => useThrottle(run, 100, { edges: [, 'leading'] });`,
      ``,
    ].join('\n');

    const output = migrate('run.js', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      "line 2: useThrottle: `edges` is not a plain array of 'leading' and 'trailing' strings. Replace it with `leading` and `trailing` by hand.",
      "line 3: useThrottle: `edges` is not a plain array of 'leading' and 'trailing' strings. Replace it with `leading` and `trailing` by hand.",
    ]);
  });

  it('reports a dynamic import of the package', () => {
    const report = vi.fn();
    const input = [`const { useTimeout } = await import('react-simplikit');`, `useTimeout(close, 100);`, ``].join('\n');

    const output = migrate('dynamic-import.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: `import()` is not followed. Migrate the calls made through it by hand.',
    ]);
  });

  it('reports a call that passes a comma expression as an argument', () => {
    const report = vi.fn();
    const input = [
      `import { usePrevious, useTimeout } from 'react-simplikit';`,
      `usePrevious(value, (log(), compare));`,
      `useTimeout((init(), close));`,
      ``,
    ].join('\n');

    const output = migrate('comma-argument.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: usePrevious: comma expression arguments are not migrated. Update this call by hand.',
      'line 3: useTimeout: comma expression arguments are not migrated. Update this call by hand.',
    ]);
  });

  it('reports a value type argument when the options are not an object literal', () => {
    const report = vi.fn();
    const input = [
      `import { useDebouncedCallback } from 'react-simplikit';`,
      `useDebouncedCallback<string>(searchOptions);`,
      `useDebouncedCallback<(value: string) => void>(searchOptions);`,
      ``,
    ].join('\n');

    const output = migrate('type-argument-options.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useDebouncedCallback: the options are not an object literal, so they were not migrated. Change onChange to callback, timeThreshold to debounceMs by hand.',
      'line 2: useDebouncedCallback: the type argument now types the callback. If it types the value, change it to `(value: string) => void` by hand.',
      'line 3: useDebouncedCallback: the options are not an object literal, so they were not migrated. Change onChange to callback, timeThreshold to debounceMs by hand.',
    ]);
  });

  it('reports a subscribeKeyboardHeight call whose arguments are spread', () => {
    const report = vi.fn();
    const input = `import { subscribeKeyboardHeight } from 'react-simplikit';\nsubscribeKeyboardHeight(...listeners);\n`;

    const output = migrate('spread-subscribe.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: subscribeKeyboardHeight now calls back right after subscribing. Pass `immediate: false` to keep the v0 behavior.',
    ]);
  });

  it('reports a returned state hook under a comment that ends in an arrow', () => {
    const report = vi.fn();
    const input = [
      `import { useBooleanState } from 'react-simplikit';`,
      `export const useOpen = () => (`,
      `  // (initial) =>`,
      `  useBooleanState()`,
      `);`,
      ``,
    ].join('\n');

    const output = migrate('commented-arrow.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
    ]);
  });
});

describe('v0-to-v1 — what it leaves alone', () => {
  it('returns a file that never names react-simplikit without parsing it', () => {
    const input = `this is not JavaScript {`;

    const output = migrate('other.ts', input);

    expect(output).toBe(input);
  });

  it('leaves an unchanged hook whose alias a nested require gives to a changed one', () => {
    const input = [
      `import { useToggle as flip } from 'react-simplikit';`,
      `function lazy() {`,
      `  const { useTimeout: flip } = require('react-simplikit');`,
      `}`,
      `flip(close, 100);`,
      ``,
    ].join('\n');

    const output = migrate('alias-clash.ts', input);

    expect(output).toBe(input);
  });

  it('does not report an export of a local named like a require inside a function', () => {
    const report = vi.fn();
    const input = [
      `function lazy() {`,
      `  const simplikit = require('react-simplikit');`,
      `  return simplikit;`,
      `}`,
      `const simplikit = {};`,
      `export default simplikit;`,
      `export { simplikit };`,
      ``,
    ].join('\n');

    const output = migrate('local-export.ts', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });

  it('leaves a v1 actions object that is read through a quoted key', () => {
    const input = [
      `import { useBooleanState } from 'react-simplikit';`,
      `const [open, actions] = useBooleanState();`,
      `const { 'toggle': flip } = actions;`,
      ``,
    ].join('\n');

    const output = migrate('quoted-key.ts', input);

    expect(output).toBe(input);
  });

  it('leaves a file that only mentions react-simplikit in a string', () => {
    const input = `describe('react-simplikit', () => { useInterval(poll, 1000); });\n`;

    const output = migrate('mention.ts', input);

    expect(output).toBe(input);
  });

  it('leaves a call to a var or a function declared in a class static block', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `class Panel {`,
      `  static {`,
      `    if (ready) {`,
      `      var useTimeout = schedule;`,
      `    }`,
      `    useTimeout(close, 100);`,
      `  }`,
      `  static {`,
      `    function useTimeout() {}`,
      `    useTimeout(close, 200);`,
      `  }`,
      `}`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('static-block-var.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });

  it('leaves a call to the name of a class expression inside that class', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `export const Timer = class useTimeout {`,
      `  start() {`,
      `    useTimeout(close, 100);`,
      `  }`,
      `};`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('class-name.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });

  it('leaves a call to a TypeScript parameter property', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `export class Panel {`,
      `  constructor(`,
      `    public useTimeout: Schedule,`,
      `    readonly wait = 100`,
      `  ) {`,
      `    useTimeout(close, wait);`,
      `  }`,
      `}`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('parameter-property.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });

  it('leaves a call to a var that reuses the name of a catch parameter', () => {
    const input = [
      `import { useTimeout } from 'react-simplikit';`,
      `export function Panel() {`,
      `  try {`,
      `    risky();`,
      `  } catch (useTimeout) {`,
      `    var useTimeout = schedule;`,
      `  }`,
      `  useTimeout(close, 100);`,
      `}`,
      `useTimeout(close, 300);`,
      ``,
    ].join('\n');

    const output = migrate('catch-var.ts', input);

    expect(output).toBe(input.replace('useTimeout(close, 300)', 'useTimeout({ onTimeout: close, delayMs: 300 })'));
  });

  it('leaves a v1 actions object that is read through a non-null assertion', () => {
    const input = [
      `import { useBooleanState } from 'react-simplikit';`,
      `const [open, actions] = useBooleanState();`,
      `actions!.toggle();`,
      ``,
    ].join('\n');

    const output = migrate('non-null-actions.ts', input);

    expect(output).toBe(input);
  });

  it('leaves a v1 actions object that an assignment destructures', () => {
    const input = [
      `import { useBooleanState } from 'react-simplikit';`,
      `let close;`,
      `const [open, actions] = useBooleanState();`,
      `({ setFalse: close } = actions);`,
      ``,
    ].join('\n');

    const output = migrate('assigned-actions.ts', input);

    expect(output).toBe(input);
  });

  it('leaves the type argument of a call that already passes callback', () => {
    const input = [
      `import { useThrottledCallback } from 'react-simplikit';`,
      `useThrottledCallback<Handler>({ callback: handle, throttleMs: 100 });`,
      ``,
    ].join('\n');

    const output = migrate('v1-type-argument.ts', input);

    expect(output).toBe(input);
  });

  it('leaves a timeThreshold prop of another component', () => {
    const input = [
      `import { ImpressionArea } from 'react-simplikit';`,
      `export const Feed = () => <Card timeThreshold={100} />;`,
      ``,
    ].join('\n');

    const output = migrate('other-component.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves spread arguments of calls that v1 does not change', () => {
    const report = vi.fn();
    const input = [
      `import { useToggle } from 'react-simplikit';`,
      `const [open, toggle] = useToggle(...flags);`,
      `const height = Math.max(...heights);`,
      ``,
    ].join('\n');

    const output = migrate('spread-arguments.ts', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });

  it('leaves a throttled JSX handler whose callback is declared elsewhere', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const onScroll = useThrottle(handleScroll, 100);`,
      `  return <div onScroll={onScroll} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves a throttled JSX handler whose event parameter has no type', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const onScroll = useThrottle(e => log(e.target), 100);`,
      `  return <div onScroll={onScroll} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves a throttled JSX handler whose event parameter has a type other than Event', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const onClick = useThrottle((e: MouseEvent) => log(e.target), 100);`,
      `  return <div onClick={onClick} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('does not report a default export of a declaration', () => {
    const report = vi.fn();
    const input = `import { useToggle } from 'react-simplikit';\nexport default function App() {\n  return useToggle();\n}\n`;

    const output = migrate('default-declaration.ts', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });

  it('does not ask for mobile-to-root when @react-simplikit/mobile is only mentioned in a string', () => {
    const report = vi.fn();
    const input = `import { useInterval } from 'react-simplikit';\ndescribe('@react-simplikit/mobile', run);\n`;

    const output = migrate('mention.ts', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });

  it('leaves a throttled JSX handler that uses the whole event', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const onScroll = useThrottle((e: Event) => log(e), 100);`,
      `  return <div onScroll={onScroll} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves a throttled JSX handler that never reads its event', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const onScroll = useThrottle((e: Event) => log(), 100);`,
      `  return <div onScroll={onScroll} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves a throttled handler that no JSX attribute passes', () => {
    const input = [
      `import { useThrottle } from 'react-simplikit';`,
      `export function Panel() {`,
      `  const listener = useThrottle((e: Event) => log(e.target), 100);`,
      `  window.addEventListener('scroll', listener);`,
      `  return <div onScroll={handleScroll} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrate('event.tsx', input);

    expect(output).toBe(input);
  });

  it('leaves a useInterval mock that returns nothing', () => {
    const report = vi.fn();
    const input = `vi.mock('react-simplikit', () => ({ useInterval: () => undefined }));\n`;

    const output = migrateFrom('0.0.42', 'mock.js', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });
});

describe('v0-to-v1 — the effect that keeps the immediate call of useVisibilityEvent', () => {
  it('calls the useEffect the file already imports', () => {
    const input = [
      `import { useEffect as useMount } from 'react';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect as useMount } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useMount(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('calls useEffect through a default import of React', () => {
    const input = [
      `import React from 'react';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import React from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  React.useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('imports useEffect when the file only imports types from react', () => {
    const input = [
      `import type { FC } from 'react';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import type { FC } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('imports useEffect with the CRLF line ending the file uses', () => {
    const input = [
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\r\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\r\n')
    );
  });

  it('keeps an inline callback in a variable without a type in JavaScript', () => {
    const input = [
      `import { useEffect } from 'react';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(state => load(state), { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  const handleVisibilityChange = state => load(state);`,
        `  useVisibilityEvent(handleVisibilityChange);`,
        `  useEffect(() => {`,
        `    handleVisibilityChange(document.visibilityState);`,
        `  }, [handleVisibilityChange]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('requires useEffect in a file that requires react-simplikit', () => {
    const input = [
      `const { useVisibilityEvent } = require('react-simplikit');`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.js', input);

    expect(output).toBe(
      [
        `const { useEffect } = require('react');`,
        `const { useVisibilityEvent } = require('react-simplikit');`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('imports useEffect when react is only required inside a mock factory', () => {
    const input = [
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `jest.mock('./ad', () => { const React = require('react'); return { Ad: () => React.createElement('div') }; });`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.test.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `jest.mock('./ad', () => { const React = require('react'); return { Ad: () => React.createElement('div') }; });`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('calls the useEffect the file already requires', () => {
    const input = [
      `const { useState, useEffect: useMount } = require('react');`,
      `const { useVisibilityEvent } = require('react-simplikit');`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.js', input);

    expect(output).toBe(
      [
        `const { useState, useEffect: useMount } = require('react');`,
        `const { useVisibilityEvent } = require('react-simplikit');`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useMount(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('adds useEffect to the names the file requires from react', () => {
    const input = [
      `const { useState } = require('react');`,
      `const { useVisibilityEvent } = require('react-simplikit');`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.js', input);

    expect(output).toBe(
      [
        `const { useEffect, useState } = require('react');`,
        `const { useVisibilityEvent } = require('react-simplikit');`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('calls useEffect through a required React', () => {
    const input = [
      `const React = require('react');`,
      `const { useVisibilityEvent } = require('react-simplikit');`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.js', input);

    expect(output).toBe(
      [
        `const React = require('react');`,
        `const { useVisibilityEvent } = require('react-simplikit');`,
        `function Ad({ load }) {`,
        `  useVisibilityEvent(load);`,
        `  React.useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('leaves the comments above and below the call in place', () => {
    const input = [
      `import { useEffect } from 'react';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  // first ad`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `  // next ad`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useVisibilityEvent } from 'react-simplikit';`,
        `function Ad({ load }) {`,
        `  // first ad`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `  // next ad`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('reports the call when useEffect already comes from another package', () => {
    const report = vi.fn();
    const input = [
      `import { useEffect } from 'preact/hooks';`,
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `function Ad({ load }) {`,
      `  useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.4.0', 'ad.jsx', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.',
    ]);
  });
});

describe('v0-to-v1 — the version it upgrades from', () => {
  const input = [
    `import { useEffect } from 'react';`,
    `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
    `function useFeed(load, enabled) {`,
    `  useInterval(load, { delay: 100, immediate: true, enabled });`,
    `  useVisibilityEvent(load, { immediate: true });`,
    `  return useIntersectionObserver(load, { threshold: 0 });`,
    `}`,
    ``,
  ].join('\n');

  it('keeps no extra runs without a version', () => {
    const output = migrate('feed.js', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
        `function useFeed(load, enabled) {`,
        `  useInterval({ onTick: load, delayMs: 100, immediate: true, enabled });`,
        `  useVisibilityEvent(load, { immediate: true });`,
        `  return useIntersectionObserver({ onIntersect: load, threshold: 0 });`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('keeps no extra runs from 0.4.1, which already runs like v1', () => {
    const output = migrateFrom('0.4.1', 'feed.js', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
        `function useFeed(load, enabled) {`,
        `  useInterval({ onTick: load, delayMs: 100, immediate: true, enabled });`,
        `  useVisibilityEvent(load, { immediate: true });`,
        `  return useIntersectionObserver({ onIntersect: load, threshold: 0 });`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('keeps only the immediate call of useVisibilityEvent from 0.3.0', () => {
    const output = migrateFrom('0.3.0', 'feed.js', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
        `function useFeed(load, enabled) {`,
        `  useInterval({ onTick: load, delayMs: 100, immediate: true, enabled });`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `  return useIntersectionObserver({ onIntersect: load, threshold: 0 });`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('keeps the runs of useIntersectionObserver too from 0.0.51', () => {
    const output = migrateFrom('0.0.51', 'feed.js', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
        `function useFeed(load, enabled) {`,
        `  useInterval({ onTick: load, delayMs: 100, immediate: true, enabled });`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `  return useIntersectionObserver({ onIntersect: load, threshold: 0 }).bind(null /* observe again on every render, as in v0 */);`,
        `}`,
        ``,
      ].join('\n')
    );
  });

  it('keeps the immediate call of useInterval too from 0.0.50', () => {
    const output = migrateFrom('0.0.50', 'feed.js', input);

    expect(output).toBe(
      [
        `import { useEffect } from 'react';`,
        `import { useInterval, useIntersectionObserver, useVisibilityEvent } from 'react-simplikit';`,
        `function useFeed(load, enabled) {`,
        `  useInterval({ onTick: load, delayMs: 100, immediate: enabled !== false, enabled });`,
        `  useVisibilityEvent(load);`,
        `  useEffect(() => {`,
        `    load(document.visibilityState);`,
        `  }, [load]);`,
        `  return useIntersectionObserver({ onIntersect: load, threshold: 0 }).bind(null /* observe again on every render, as in v0 */);`,
        `}`,
        ``,
      ].join('\n')
    );
  });
});

describe('v0-to-v1 — the calls whose extra runs it keeps', () => {
  it('binds a useIntersectionObserver call it could not migrate only once', () => {
    const report = vi.fn();
    const input = [
      `import { useIntersectionObserver } from 'react-simplikit';`,
      `function useFeed(load) {`,
      `  return useIntersectionObserver(`,
      `    () => load(), // next page`,
      `    { threshold: 0 }`,
      `  );`,
      `}`,
      ``,
    ].join('\n');
    const expected = input.replace('  );', '  ).bind(null /* observe again on every render, as in v0 */);');

    const output = migrateFrom('0.0.42', 'feed.js', input, report);
    const secondRun = migrateFrom('0.0.42', 'feed.js', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 4: useIntersectionObserver: a comment or parentheses sit between the arguments. Move onIntersect into the options object by hand.',
    ]);
  });

  it('does not bind a callback that only sets its own state, even next to a setter of the same name', () => {
    const input = [
      `import { useIntersectionObserver } from 'react-simplikit';`,
      `function Banner() {`,
      `  const [seen, setSeen] = useState(false);`,
      `  return useIntersectionObserver(entry => setSeen(entry.isIntersecting), { threshold: 0 });`,
      `}`,
      `function Card() {`,
      `  const [seen, setSeen] = useState(false);`,
      `  return <button onClick={() => setSeen(true)} />;`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'banner.jsx', input);

    expect(output).toBe(
      input.replace(
        'useIntersectionObserver(entry => setSeen(entry.isIntersecting), { threshold: 0 })',
        'useIntersectionObserver({ onIntersect: entry => setSeen(entry.isIntersecting), threshold: 0 })'
      )
    );
  });

  it('does not bind a useLongPress call', () => {
    const input = [
      `import { useLongPress } from 'react-simplikit';`,
      `const useOpen = open => useLongPress(open, { delay: 800 });`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'press.js', input);

    expect(output).toBe(
      input.replace('useLongPress(open, { delay: 800 })', 'useLongPress({ onLongPress: open, delayMs: 800 })')
    );
  });

  it('adds no immediate call to a useInterval that only sets `enabled`', () => {
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `const usePoll = (poll, enabled) => useInterval(poll, { delay: 100, enabled });`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'interval.js', input);

    expect(output).toBe(
      input.replace(
        'useInterval(poll, { delay: 100, enabled })',
        'useInterval({ onTick: poll, delayMs: 100, enabled })'
      )
    );
  });

  it('passes an `enabled` read from props to `immediate` without parentheses', () => {
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `const usePoll = (poll, props) => useInterval(poll, { delay: 100, immediate: true, enabled: props.enabled });`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'interval.js', input);

    expect(output).toBe(
      input.replace(
        'useInterval(poll, { delay: 100, immediate: true, enabled: props.enabled })',
        'useInterval({ onTick: poll, delayMs: 100, immediate: props.enabled !== false, enabled: props.enabled })'
      )
    );
  });

  it('leaves a useIntersectionObserver mock that returns a function', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ useIntersectionObserver: () => vi.fn() }));`,
      `vi.mock('react-simplikit', () => ({ useIntersectionObserver: () => () => {} }));`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'mock.js', input, report);

    expect(output).toBe(input);
    expect(report).not.toHaveBeenCalled();
  });
});

describe('v0-to-v1 — calls whose v0 behavior it cannot keep', () => {
  it('reports a useInterval whose `immediate` or `enabled` calls a hook', () => {
    const report = vi.fn();
    const input = [
      `import { useInterval } from 'react-simplikit';`,
      `useInterval(tick, { delay: 100, immediate: true, enabled: useVisible() });`,
      `useInterval(tick, { delay: 100, immediate: true, enabled: useFlag<boolean>('tick') });`,
      `useInterval(tick, { delay: 100, immediate: useFlag(), enabled: visible });`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'interval.ts', input, report);

    expect(output).toBe(
      [
        `import { useInterval } from 'react-simplikit';`,
        `useInterval({ onTick: tick, delayMs: 100, immediate: true, enabled: useVisible() });`,
        `useInterval({ onTick: tick, delayMs: 100, immediate: true, enabled: useFlag<boolean>('tick') });`,
        `useInterval({ onTick: tick, delayMs: 100, immediate: useFlag(), enabled: visible });`,
        ``,
      ].join('\n')
    );
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useInterval: v1 runs the immediate call only the first time `enabled` turns on. Keep the hook results in variables and pass `enabled` to `immediate` too.',
      'line 3: useInterval: v1 runs the immediate call only the first time `enabled` turns on. Keep the hook results in variables and pass `enabled` to `immediate` too.',
      'line 4: useInterval: v1 runs the immediate call only the first time `enabled` turns on. Keep the hook results in variables and pass `enabled` to `immediate` too.',
    ]);
  });

  it('reports observer options that may be a new object on every render', () => {
    const report = vi.fn();
    const input = [
      `import { useIntersectionObserver } from 'react-simplikit';`,
      `const useSeen = (onSeen, options) => useIntersectionObserver(onSeen, options);`,
      `const useRoot = onSeen => useIntersectionObserver(onSeen, createOptions());`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'observer.js', input, report);

    expect(output).toBe(
      [
        `import { useIntersectionObserver } from 'react-simplikit';`,
        `const useSeen = (onSeen, options) => useIntersectionObserver({ onIntersect: onSeen, ...options });`,
        `const useRoot = onSeen => useIntersectionObserver({ onIntersect: onSeen, ...createOptions() });`,
        ``,
      ].join('\n')
    );
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useIntersectionObserver: v1 compares the options by value, so a new options object no longer observes the element again. Check that the callback does not rely on it.',
      'line 3: useIntersectionObserver: v1 compares the options by value, so a new options object no longer observes the element again. Check that the callback does not rely on it.',
    ]);
  });

  it('reports an immediate useVisibilityEvent it cannot split into two statements', () => {
    const report = vi.fn();
    const input = [
      `import { useVisibilityEvent } from 'react-simplikit';`,
      `const useLoad = load => useVisibilityEvent(load, { immediate: true });`,
      `function useAd(load, options) {`,
      `  useVisibilityEvent(load, options);`,
      `  useVisibilityEvent(load, { immediate: true /* first ad */ });`,
      `  if (load) useVisibilityEvent(load, { immediate: true });`,
      `}`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'visibility.js', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.',
      'line 4: useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.',
      'line 5: useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.',
      'line 6: useVisibilityEvent: with `immediate`, v1 calls back once on mount and not again when the callback changes. If the callback must run again, call it from a `useEffect` that depends on it.',
    ]);
  });

  it('reports a useIntersectionObserver mock whose ref the migrated call cannot bind', () => {
    const report = vi.fn();
    const input = [
      `vi.mock('react-simplikit', () => ({ useIntersectionObserver: vi.fn() }));`,
      `vi.mock('react-simplikit', () => ({ useIntersectionObserver: () => ({ current: null }) }));`,
      ``,
    ].join('\n');

    const output = migrateFrom('0.0.42', 'mock.js', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 1: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 2: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
    ]);
  });
});
