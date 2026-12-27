import fc from 'fast-check';
import semver from 'semver';
import { describe, expect, it } from 'vitest';

import { transformPackageJson } from './transformPackageJson.ts';

describe('transformPackageJson — dependency fields', () => {
  it('swaps the mobile dependency for the root package', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "^0.1.1",\n    "react": "^19.0.0"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "dependencies": {\n    "react": "^19.0.0",\n    "react-simplikit": "^0.2.0"\n  }\n}\n`
    );
    expect(result.manual).toEqual([]);
  });

  it('swaps the dependency in optionalDependencies', () => {
    const input = `{\n  "optionalDependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "optionalDependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`);
  });

  it('swaps the dependency in every field that declared it', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  },\n  "devDependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "dependencies": {\n    "react-simplikit": "^0.2.0"\n  },\n  "devDependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`
    );
  });

  it('adds the root package to the field that had the old one even when another field already has it', () => {
    const input = `{\n  "devDependencies": {\n    "react-simplikit": "^0.2.0"\n  },\n  "dependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "devDependencies": {\n    "react-simplikit": "^0.2.0"\n  },\n  "dependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`
    );
  });

  it('skips a dependency field that is a string', () => {
    const input = `{\n  "dependencies": "@react-simplikit/mobile"\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(input);
    expect(result.manual).toEqual([
      'package.json still names @react-simplikit/mobile outside the dependency fields. Check it by hand.',
    ]);
  });

  it('skips a dependency field that is null and still rewrites the others', () => {
    const input = `{\n  "dependencies": null,\n  "devDependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "dependencies": null,\n  "devDependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`
    );
  });
});

describe('transformPackageJson — formatting', () => {
  it('keeps the absence of a trailing newline', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}`);
  });
});

describe('transformPackageJson — a byte order mark', () => {
  it('reads a manifest that starts with a byte order mark and keeps the mark', () => {
    const input = `\uFEFF{\n  "dependencies": {\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`\uFEFF{\n  "dependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`);
  });
});

describe('transformPackageJson — what it leaves alone', () => {
  it('returns a manifest without the old package untouched', () => {
    const input = `{\n  "dependencies": {\n    "react": "^19.0.0"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react": "^19.0.0"\n  }\n}\n`);
    expect(result.manual).toEqual([]);
  });

  it('reports resolutions and overrides instead of editing them', () => {
    const input = `{\n  "resolutions": {\n    "@react-simplikit/mobile": "0.1.1"\n  },\n  "overrides": {\n    "@react-simplikit/mobile": "0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(input);
    expect(result.manual).toEqual([
      '"resolutions" still pins @react-simplikit/mobile. Remove it by hand — its meaning differs per package manager.',
      '"overrides" still pins @react-simplikit/mobile. Remove it by hand — its meaning differs per package manager.',
    ]);
  });

  it('reports a mention outside the dependency fields', () => {
    const input = `{\n  "peerDependenciesMeta": {\n    "@react-simplikit/mobile": { "optional": true }\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(input);
    expect(result.manual).toEqual([
      'package.json still names @react-simplikit/mobile outside the dependency fields. Check it by hand.',
    ]);
  });

  it('throws when the manifest root is not an object', () => {
    const input = `["@react-simplikit/mobile"]`;

    expect(() => transformPackageJson(input)).toThrow('package.json must contain a JSON object at its root');
  });
});

describe('transformPackageJson — the react-simplikit range it writes', () => {
  it('keeps a range whose major is above the floor even when its minor is lower', () => {
    const input = `{\n  "dependencies": {\n    "react-simplikit": "^1.0.0",\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react-simplikit": "^1.0.0"\n  }\n}\n`);
    expect(result.manual).toEqual([]);
  });

  it('raises a wildcard, because a lockfile could keep a version below the floor under it', () => {
    const input = `{\n  "dependencies": {\n    "react-simplikit": "*",\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react-simplikit": "^0.2.0"\n  }\n}\n`);
    expect(result.manual).toEqual([]);
  });
});

describe('transformPackageJson — specs that are not version ranges', () => {
  it('keeps a file: path from the old package without reading a version out of it', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "file:../mobile-0.1.1.tgz"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react-simplikit": "file:../mobile-0.1.1.tgz"\n  }\n}\n`);
    expect(result.manual).toEqual([
      '"dependencies" pinned @react-simplikit/mobile as `file:../mobile-0.1.1.tgz`, which is not a version range. Point react-simplikit at the same source by hand.',
    ]);
  });

  it('keeps an existing protocol spec that carries a version instead of flattening it', () => {
    const input = `{\n  "dependencies": {\n    "react-simplikit": "workspace:^0.1.1",\n    "@react-simplikit/mobile": "^0.1.1"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(`{\n  "dependencies": {\n    "react-simplikit": "workspace:^0.1.1"\n  }\n}\n`);
    expect(result.manual).toEqual([
      '"dependencies" points react-simplikit at `workspace:^0.1.1`, so its version cannot be checked against the 0.2.0 floor. Confirm that source ships 0.2.0 or newer.',
    ]);
  });

  it('reports a mention outside the dependency fields next to a dependency it could not check', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "catalog:"\n  },\n  "pnpm": {\n    "overrides": {\n      "@react-simplikit/mobile": "0.1.1"\n    }\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "dependencies": {\n    "react-simplikit": "catalog:"\n  },\n  "pnpm": {\n    "overrides": {\n      "@react-simplikit/mobile": "0.1.1"\n    }\n  }\n}\n`
    );
    expect(result.manual).toEqual([
      '"dependencies" pinned @react-simplikit/mobile as `catalog:`, which is not a version range. Point react-simplikit at the same source by hand.',
      'package.json still names @react-simplikit/mobile outside the dependency fields. Check it by hand.',
    ]);
  });

  it('reports a dependency once when its version names the package', () => {
    const input = `{\n  "dependencies": {\n    "@react-simplikit/mobile": "patch:@react-simplikit/mobile@0.1.1#fix.patch"\n  }\n}\n`;

    const result = transformPackageJson(input);

    expect(result.text).toBe(
      `{\n  "dependencies": {\n    "react-simplikit": "patch:@react-simplikit/mobile@0.1.1#fix.patch"\n  }\n}\n`
    );
    expect(result.manual).toEqual([
      '"dependencies" pinned @react-simplikit/mobile as `patch:@react-simplikit/mobile@0.1.1#fix.patch`, which is not a version range. Point react-simplikit at the same source by hand.',
    ]);
  });
});

describe('transformPackageJson — the floor holds for any registry range', () => {
  const version = fc.tuple(fc.nat({ max: 3 }), fc.nat({ max: 12 }), fc.nat({ max: 12 })).map(parts => parts.join('.'));
  const range = fc.oneof(
    version,
    version.map(v => `^${v}`),
    version.map(v => `~${v}`),
    version.map(v => `>=${v}`),
    version.map(v => `<${v}`),
    version.map(v => `${v}-beta.1`),
    fc.constantFrom('*', '', 'x', '0.x', '1.x')
  );

  // A property test needs an oracle: semver, not the transform, decides what the right answer is.
  it('leaves a range alone exactly when every version it admits is on or above the floor', () => {
    fc.assert(
      fc.property(range, existing => {
        const input = JSON.stringify({
          dependencies: { 'react-simplikit': existing, '@react-simplikit/mobile': '^0.1.1' },
        });

        const { text } = transformPackageJson(input);

        expect(JSON.parse(text)).toEqual({
          dependencies: { 'react-simplikit': semver.subset(existing, '>=0.2.0') ? existing : '^0.2.0' },
        });
      })
    );
  });
});
