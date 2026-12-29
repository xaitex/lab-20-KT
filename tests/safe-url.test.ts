import { describe, expect, it } from 'vitest';
import { buildImagePath } from '../src/images.js';
import { setSafeHref, toSafeUrl } from '../src/safe-url.js';

const BASE = 'https://example.com/catalog/index.html';

describe('toSafeUrl', () => {
  it.each([
    ['https://example.org/a', 'https://example.org/a'],
    ['http://localhost:3000/', 'http://localhost:3000/'],
    ['details.html?id=e1', 'https://example.com/catalog/details.html?id=e1'],
    ['//example.org/a', 'https://example.org/a'],
    ['  images/e1-640.webp ', 'https://example.com/catalog/images/e1-640.webp'],
  ])('приймає «%s»', (value, expected) => {
    expect(toSafeUrl(value, BASE)).toBe(expected);
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://example.com/1',
    'https://',
  ])('відхиляє «%s»', (value) => {
    expect(toSafeUrl(value, BASE)).toBeNull();
  });

  it('відносна адреса без придатної бази - null', () => {
    expect(toSafeUrl('details.html', '')).toBeNull();
  });

  it('назва зображення з даних не стає протоколом', () => {
    expect(toSafeUrl(buildImagePath('javascript:alert(1)', 640), BASE)).toBe(
      'https://example.com/catalog/images/javascript%3Aalert(1)-640.webp',
    );
  });
});

describe('setSafeHref', () => {
  it('записує перевірену адресу', () => {
    const link = document.createElement('a');
    setSafeHref(link, 'https://example.org/');
    expect(link.href).toBe('https://example.org/');
  });

  it('небезпечна адреса: замість посилання його текст', () => {
    const title = document.createElement('h3');
    const link = document.createElement('a');
    link.textContent = 'Станова тяга';
    title.append(link);
    setSafeHref(link, 'javascript:alert(1)');
    expect(title.innerHTML).toBe('Станова тяга');
  });
});
