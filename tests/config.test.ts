import { expect, it } from 'vitest';
import { readDataSource } from '../src/config.js';

it.each([
  ['http://localhost:5173/index.html', 'api'],
  ['http://127.0.0.1:4173/', 'api'],
  ['https://xaitex.github.io/lab-20-KT/', 'mock'],
  ['http://localhost:5173/?source=mock', 'mock'],
  ['https://xaitex.github.io/lab-20-KT/?source=api', 'api'],
  ['https://xaitex.github.io/lab-20-KT/?source=ftp', 'mock'],
])('джерело даних для %s - %s', (url, expected) => {
  expect(readDataSource(new URL(url))).toBe(expected);
});
