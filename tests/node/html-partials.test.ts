// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  addRenderBlocking,
  includePartials,
  markCurrentPage,
  readPartial,
} from '../../html-partials.js';
import { SITE_URL } from '../../src/config.js';
import config from '../../vite.config.js';

const PARTIALS: Record<string, string> = {
  'site-header.html':
    '<nav><a href="%BASE_URL%index.html">Каталог</a><a href="%BASE_URL%about.html">Про</a></nav>',
  'site-footer.html': '<footer>2026</footer>',
};

function load(name: string): string {
  const partial = PARTIALS[name];
  if (partial === undefined) {
    throw new Error(`Немає фрагмента ${name}`);
  }
  return partial;
}

describe('includePartials', () => {
  it('підставляє фрагмент і позначає поточну сторінку', () => {
    const html = '<body><!-- include: site-header.html --></body>';
    expect(includePartials(html, 'index.html', load)).toBe(
      '<body><nav><a href="%BASE_URL%index.html" aria-current="page">Каталог</a><a href="%BASE_URL%about.html">Про</a></nav></body>',
    );
  });

  it('підставляє кілька фрагментів', () => {
    const html = '<!--include:site-header.html--><main></main><!-- include:  site-footer.html  -->';
    const result = includePartials(html, 'admin.html', load);
    expect(result).toContain('<nav>');
    expect(result).toContain('<footer>2026</footer>');
    expect(result).not.toContain('include');
  });

  it('сторінку без директив не змінює, навіть з посиланням на себе', () => {
    const html = '<!-- звичайний коментар --><a href="index.html">Каталог</a>';
    expect(includePartials(html, 'index.html', load)).toBe(html);
  });

  it('відсутній фрагмент - помилка з його назвою', () => {
    const html = '<!-- include: no-such.html -->';
    expect(() => includePartials(html, 'index.html', load)).toThrow('no-such.html');
  });

  it.each(['../secret.html', 'sub/header.html', 'C:\\header.html', 'header.txt', ''])(
    "приймає лише ім'я файлу, а не «%s»",
    (name) => {
      const html = `<!-- include: ${name} -->`;
      expect(() => includePartials(html, 'index.html', load)).toThrow("лише ім'я файлу");
    },
  );

  it('символи $& у фрагменті лишаються текстом', () => {
    expect(includePartials('<!-- include: price.html -->', 'a.html', () => '$& $1')).toBe('$& $1');
  });
});

describe('markCurrentPage', () => {
  it('позначає лише посилання на поточну сторінку', () => {
    const html = '<a href="%BASE_URL%about.html">Про</a><a href="%BASE_URL%index.html">Каталог</a>';
    expect(markCurrentPage(html, 'about.html')).toBe(
      '<a href="%BASE_URL%about.html" aria-current="page">Про</a><a href="%BASE_URL%index.html">Каталог</a>',
    );
  });

  it('не плутає сторінки зі схожими іменами й адреси з параметрами', () => {
    const html =
      '<a href="%BASE_URL%admin-edit.html">1</a><a href="%BASE_URL%admin.html?id=1">2</a>';
    expect(markCurrentPage(html, 'admin.html')).toBe(html);
  });
});

describe('readPartial', () => {
  let directory = '';

  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'partials-'));
    writeFileSync(join(directory, 'one.html'), '<p>Один</p>\n');
  });

  afterAll(() => {
    rmSync(directory, { recursive: true });
  });

  it('читає файл без порожніх рядків на краях', () => {
    expect(readPartial(directory, 'one.html')).toBe('<p>Один</p>');
  });

  it('відсутній файл - виняток, який зупинить збирання', () => {
    expect(() => readPartial(directory, 'two.html')).toThrow('two.html');
  });
});

describe('фрагменти проєкту', () => {
  const directory = resolve(import.meta.dirname, '../../partials');

  it.each([
    ['index.html', 1],
    ['about.html', 1],
    ['admin.html', 0],
  ])('у шапці сторінки %s позначено посилань: %d', (page, count) => {
    const html = includePartials('<!-- include: site-header.html -->', page, (name) =>
      readPartial(directory, name),
    );
    expect(html.split('aria-current="page"')).toHaveLength(count + 1);
  });

  // сторінку 404 видно за адресою будь-якої глибини, відносне посилання звідти нікуди не веде
  it.each(['site-header.html', 'site-footer.html'])('у %s немає відносних адрес', (name) => {
    const addresses = Array.from(
      readPartial(directory, name).matchAll(/(?:href|action|src)="([^"]*)"/g),
      ([, address]) => address,
    );
    expect(addresses.length).toBeGreaterThan(0);
    for (const address of addresses) {
      expect(address).toMatch(/^(?:%BASE_URL%|https:|mailto:)/);
    }
  });

  it.skip('базова адреса збірки збігається з адресою сайту', () => {
    expect(config.base).toBe(new URL(SITE_URL).pathname);
  });
});

describe('addRenderBlocking', () => {
  it('повертає зібраному модулю id і blocking="render"', () => {
    const html = '<script type="module" crossorigin src="./assets/details-1.js"></script>';
    expect(addRenderBlocking(html, 'details-module')).toBe(
      '<script type="module" id="details-module" blocking="render" crossorigin src="./assets/details-1.js"></script>',
    );
  });

  it('без зібраного модуля зупиняє збирання', () => {
    expect(() => addRenderBlocking('<p></p>', 'details-module')).toThrow('details-module');
  });
});
