// ==============================================================
// Name:    origin-pattern.test
// Goal:    Patterns drop the path and the port.
// ==============================================================
import { expect, test } from 'bun:test';
import { originPattern } from './origin-pattern';

test('a URL gives its site pattern', () => {
  expect(originPattern('https://de.example/guides/x?y=1#z')).toBe('https://de.example/*');
});

test('the port is left out, for Firefox', () => {
  expect(originPattern('http://localhost:5173/')).toBe('http://localhost/*');
  expect(originPattern('http://localhost:5173')).toBe('http://localhost/*');
});
