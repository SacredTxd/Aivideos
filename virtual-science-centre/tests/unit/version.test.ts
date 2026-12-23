import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { VERSION } from '../../src/version';

it('the menu names the version of the package', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  expect(pkg.version.split('.')[0]).toBe(String(VERSION));
});
