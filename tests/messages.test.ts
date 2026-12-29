import { describe, expect, it } from 'vitest';
import { formatBound, getNativeMessage } from '../src/messages.js';

function messageFor(attributes: Record<string, string>, value: string): string {
  const input = document.createElement('input');
  for (const [name, text] of Object.entries(attributes)) {
    input.setAttribute(name, text);
  }
  input.value = value;
  return getNativeMessage(input);
}

describe('getNativeMessage', () => {
  it.each([
    ['коректне значення', { type: 'text', required: '' }, 'Жим', ''],
    ["порожнє обов'язкове", { type: 'text', required: '' }, '', 'Заповніть це поле'],
    [
      'власний текст з атрибута',
      { type: 'text', required: '', 'data-required-message': 'Введіть назву' },
      '',
      'Введіть назву',
    ],
    ['не адреса пошти', { type: 'email' }, 'abc', 'Введіть адресу у форматі name@example.com'],
    [
      'не той формат',
      { type: 'tel', pattern: '\\+380[0-9]{9}', 'data-pattern-message': 'Формат +380' },
      '050',
      'Формат +380',
    ],
    ['менше за min', { type: 'number', min: '1' }, '0', 'Значення має бути не менше 1'],
    ['більше за max', { type: 'number', max: '20' }, '21', 'Значення має бути не більше 20'],
    ['дробове число', { type: 'number', step: '1' }, '2.5', 'Введіть ціле число'],
    [
      'рання дата',
      { type: 'date', min: '2024-01-01' },
      '2023-12-31',
      'Оберіть дату не раніше 01.01.2024',
    ],
    ['пізній час', { type: 'time', max: '20:30' }, '21:00', 'Оберіть час не пізніше 20:30'],
  ])('%s', (_label, attributes, value, expected) => {
    expect(messageFor(attributes, value)).toBe(expected);
  });
});

it.each([
  ['2024-01-01', '01.01.2024'],
  ['2026-12-07T08:00', '07.12.2026 08:00'],
])('formatBound: %s -> %s', (value, expected) => {
  expect(formatBound(value)).toBe(expected);
});
