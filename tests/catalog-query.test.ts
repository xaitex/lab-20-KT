import { describe, expect, it } from 'vitest';
import {
  buildCatalogParams,
  parsePageNumber,
  readCatalogQuery,
  writeCatalogQuery,
} from '../src/catalog-query.js';
import { requireElement } from '../src/dom.js';
import { fillFilterForm, readQueryFromForm } from '../src/filter-form.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';
import type { CatalogQuery } from '../src/types/catalog-query.js';
import { toFormData } from './helpers.js';
import { openCatalog } from './pages.js';

const query: CatalogQuery = {
  query: 'жим',
  category: 'chest',
  difficulty: 'advanced',
  sort: 'reps-desc',
  baseOnly: true,
  page: 2,
};

describe('readCatalogQuery', () => {
  it('замінює некоректні параметри адреси початковими', () => {
    const params = new URLSearchParams('category=juice&difficulty=hard&sort=random&page=-2');
    expect(readCatalogQuery(params)).toEqual(DEFAULT_QUERY);
  });

  it('читає те, що записала writeCatalogQuery', () => {
    expect(readCatalogQuery(new URLSearchParams(writeCatalogQuery(query)))).toEqual(query);
  });
});

describe('writeCatalogQuery', () => {
  it('не записує початкових значень', () => {
    expect(writeCatalogQuery(DEFAULT_QUERY)).toBe('');
    expect(writeCatalogQuery({ ...DEFAULT_QUERY, category: 'arms' })).toBe('category=arms');
  });

  it('зберігає сторонні параметри й прибирає застарілі свої', () => {
    const current = new URLSearchParams('page=3&source=mock');
    expect(writeCatalogQuery(DEFAULT_QUERY, current)).toBe('source=mock');
  });
});

describe('parsePageNumber', () => {
  it.each([
    ['3', 3],
    ['0', 1],
    ['-2', 1],
    ['1.5', 1],
    ['abc', 1],
    [null, 1],
  ])('%s -> %d', (raw, expected) => {
    expect(parsePageNumber(raw)).toBe(expected);
  });
});

describe('buildCatalogParams', () => {
  it('збирає групу, рівень і пошук в один параметр _where', () => {
    const { _where, ...rest } = buildCatalogParams({ ...query, baseOnly: false }, 6);
    expect(rest).toEqual({ _sort: '-reps', _page: '2', _per_page: '6' });
    expect(JSON.parse(_where ?? '')).toEqual({
      category: { eq: 'chest' },
      difficulty: { eq: 'advanced' },
      or: [{ title: { contains: 'жим' } }, { description: { contains: 'жим' } }],
    });
  });

  it('позначку «лише базові» передає як умову', () => {
    const { _where } = buildCatalogParams({ ...DEFAULT_QUERY, baseOnly: true }, 6);
    expect(JSON.parse(_where ?? '')).toEqual({ isBase: { eq: true } });
  });

  it('без умов не додає _where', () => {
    expect(buildCatalogParams(DEFAULT_QUERY, 6)).not.toHaveProperty('_where');
  });
});

describe('readQueryFromForm', () => {
  it('підроблені значення полів замінює початковими', () => {
    const data = toFormData({ q: 'жим', category: 'juice', sort: 'price-asc' });
    expect(readQueryFromForm(data)).toEqual({ ...DEFAULT_QUERY, query: 'жим' });
  });

  it('порожня форма - початковий стан', () => {
    expect(readQueryFromForm(new FormData())).toEqual(DEFAULT_QUERY);
  });

  it('читає коректні значення і завжди відкриває першу сторінку', () => {
    const data = toFormData({
      q: 'жим',
      category: 'chest',
      difficulty: 'advanced',
      sort: 'reps-desc',
      baseOnly: 'true',
    });
    expect(readQueryFromForm(data)).toEqual({ ...query, page: 1 });
  });
});

it('fillFilterForm заповнює справжню форму так, що з неї читається той самий стан', () => {
  openCatalog();
  const form = requireElement('#catalog-filter-form', HTMLFormElement);
  fillFilterForm(form, query);
  expect(readQueryFromForm(new FormData(form))).toEqual({ ...query, page: 1 });
});
