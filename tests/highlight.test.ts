import { describe, expect, it } from 'vitest';
import { createHighlightedText } from '../src/highlight.js';

function highlight(text: string, query: string): string {
  const element = document.createElement('p');
  element.append(...createHighlightedText(text, query));
  return element.innerHTML;
}

describe('createHighlightedText', () => {
  it.each([
    ['Станова тяга', 'ТЯГА', 'Станова <mark>тяга</mark>'],
    ['Жим лежачи', '  жим ', '<mark>Жим</mark> лежачи'],
    ['Жим лежачи', 'тяга', 'Жим лежачи'],
    ['Жим лежачи', '', 'Жим лежачи'],
    ['a <b> c', '<b>', 'a <mark>&lt;b&gt;</mark> c'],
  ])('«%s», запит «%s»', (text, query, expected) => {
    expect(highlight(text, query)).toBe(expected);
  });
});
