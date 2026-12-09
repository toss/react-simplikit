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

describe('v0-to-v1 — rewrites', () => {
  it('destructures the [value, actions] returns of the state hooks', () => {
    const report = vi.fn();
    const expected = readFixture('state-hooks.output.tsx');

    const output = migrate('state-hooks.tsx', readFixture('state-hooks.input.tsx'), report);
    const secondRun = migrate('state-hooks.tsx', expected);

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
    const secondRun = migrate('option-renames.tsx', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('moves the callback, delay or comparer that v1 names into the options object', () => {
    const report = vi.fn();
    const expected = readFixture('argument-options.output.tsx');

    const output = migrate('argument-options.tsx', readFixture('argument-options.input.tsx'), report);
    const secondRun = migrate('argument-options.tsx', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('follows aliases, namespaces and require, and skips other sources and shadowing names', () => {
    const report = vi.fn();
    const expected = readFixture('imports.output.tsx');

    const output = migrate('imports.tsx', readFixture('imports.input.tsx'), report);
    const secondRun = migrate('imports.tsx', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('reads angle-bracket type assertions in a .ts file', () => {
    const report = vi.fn();
    const expected = readFixture('type-assertion.output.ts');

    const output = migrate('type-assertion.ts', readFixture('type-assertion.input.ts'), report);
    const secondRun = migrate('type-assertion.ts', expected);

    expect(output).toBe(expected);
    expect(secondRun).toBe(expected);
    expect(report).not.toHaveBeenCalled();
  });

  it('keeps CRLF line endings in a multi-line options object', () => {
    const input = `import { useInterval } from 'react-simplikit';\r\nuseInterval(poll, {\r\n  delay: 1000,\r\n});\r\n`;

    const output = migrate('crlf.ts', input);

    expect(output).toBe(
      `import { useInterval } from 'react-simplikit';\r\nuseInterval({\r\n  onTick: poll,\r\n  delayMs: 1000,\r\n});\r\n`
    );
  });
});

describe('v0-to-v1 — manual review', () => {
  it('reports what it cannot rewrite safely and migrates the rest', () => {
    const report = vi.fn();
    const expected = readFixture('manual-review.output.tsx');

    const output = migrate('manual-review.tsx', readFixture('manual-review.input.tsx'), report);

    expect(output).toBe(expected);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 47: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.',
      'line 49: `import ... = require()` is not followed. Migrate the calls made through it by hand.',
      'line 51: This file re-exports react-simplikit APIs that changed in v1. Files importing them from here are not migrated; update those by hand.',
      'line 50: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 55: This test mocks react-simplikit. Mocked return values and options of APIs that changed in v1 are not migrated; update them by hand.',
      'line 6: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 10: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 11: useStorageState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 12: useBooleanState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 13: useStorageState now returns [value, actions]. Rewrite this destructuring by hand.',
      'line 14: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 15: useBooleanState now returns [value, actions]. Update the code reading its return value by hand.',
      'line 16: useCounter now returns [count, actions]. Update the code reading its return value by hand.',
      'line 17: useCounter now returns [count, actions]. Rewrite this destructuring by hand.',
      'line 18: useCounter now returns [count, actions]. Rewrite this destructuring by hand.',
      'line 20: useInterval: the second argument may be a delay or an options object. Rewrite the call as useInterval({ onTick, delayMs, ... }) by hand.',
      'line 21: useInterval: spread arguments are not migrated. Update this call by hand.',
      'line 22: useDoubleClick: the options are not an object literal, so they were not migrated. Change click to onClick, doubleClick to onDoubleClick, delay to delayMs by hand.',
      'line 23: useDoubleClick: keys inside this spread are not migrated. Check them by hand.',
      'line 24: useDoubleClick: computed keys are not migrated. Check this one by hand.',
      "line 25: useThrottle: `edges` is not a plain array of 'leading' and 'trailing' strings. Replace it with `leading` and `trailing` by hand.",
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
      'line 44: ImpressionArea: a `timeThreshold` inside these spread props is not renamed. Check it by hand.',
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

  it('reports a useLongPress call whose options it cannot rename, and arguments split by a comment', () => {
    const report = vi.fn();
    const input = [
      `import { useDebouncedValue, useLongPress } from 'react-simplikit';`,
      `useLongPress(open, pressOptions);`,
      `useLongPress(open, { delay: 800 } as Options);`,
      `useDebouncedValue(query, 300 /* ms */, { leading: true });`,
      `useLongPress(open /* hold */, { delay: 800 });`,
      ``,
    ].join('\n');

    const output = migrate('manual-arguments.ts', input, report);

    expect(output).toBe(input);
    expect(report.mock.calls.map(([message]) => message)).toEqual([
      'line 2: useLongPress: the options are not an object literal, so this call was not migrated. Move onLongPress into the options object and change delay to delayMs by hand.',
      'line 3: useLongPress: the options are not an object literal, so this call was not migrated. Move onLongPress into the options object and change delay to delayMs by hand.',
      'line 4: useDebouncedValue: a comment or parentheses sit between the arguments. Move debounceMs into the options object by hand.',
      'line 5: useLongPress: a comment or parentheses sit between the arguments. Move onLongPress into the options object and change delay to delayMs by hand.',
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

    migrate('mobile.ts', input, report);

    expect(report.mock.calls).toEqual([
      ['line 2: This file still imports @react-simplikit/mobile. Run mobile-to-root first, then run v0-to-v1 again.'],
    ]);
  });

  it('does not ask for mobile-to-root when @react-simplikit/mobile is only mentioned in a string', () => {
    const report = vi.fn();
    const input = `import { useInterval } from 'react-simplikit';\nconst name = '@react-simplikit/mobile';\n`;

    migrate('mention.ts', input, report);

    expect(report).not.toHaveBeenCalled();
  });
});

describe('v0-to-v1 — what it leaves alone', () => {
  it('returns a file that never names react-simplikit without parsing it', () => {
    const input = `this is not JavaScript {`;

    const output = migrate('other.ts', input);

    expect(output).toBe(input);
  });

  it('leaves a file that only mentions react-simplikit in a string', () => {
    const input = `describe('react-simplikit', () => { useInterval(poll, 1000); });\n`;

    const output = migrate('mention.ts', input);

    expect(output).toBe(input);
  });
});
