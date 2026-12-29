import { describe, expect, it } from 'vitest';
import { paginate } from '../src/paginate.js';

const items = [1, 2, 3, 4, 5, 6, 7];

describe('paginate', () => {
  it.each([
    ['перша', 1, { data: [1, 2, 3], page: 1 }],
    ['середня', 2, { data: [4, 5, 6], page: 2 }],
    ['остання неповна', 3, { data: [7], page: 3 }],
    ['номер за межами дає останню', 99, { data: [7], page: 3 }],
  ])('%s сторінка', (_label, page, expected) => {
    expect(paginate(items, page, 3)).toEqual({ ...expected, pages: 3, total: 7 });
  });

  it('порожній масив - одна порожня сторінка', () => {
    expect(paginate([], 1, 6)).toEqual({ data: [], page: 1, pages: 1, total: 0 });
  });
});
