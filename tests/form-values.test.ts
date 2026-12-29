import { describe, expect, it } from 'vitest';
import { parseOptionalNumber, readText } from '../src/form-values.js';

describe('parseOptionalNumber', () => {
  it.each([
    ['', null],
    ['   ', null],
    ['abc', null],
    [' 12 ', 12],
    ['0', 0],
    ['2.5', 2.5],
  ])('"%s" -> %s', (text, expected) => {
    expect(parseOptionalNumber(text)).toBe(expected);
  });
});

it('readText для файлу й відсутнього поля дає порожній рядок', () => {
  const data = new FormData();
  data.append('image', new File(['x'], 'squat.jpg'));
  expect(readText(data, 'image')).toBe('');
  expect(readText(data, 'missing')).toBe('');
});
