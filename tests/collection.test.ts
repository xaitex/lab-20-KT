import { describe, expect, it } from 'vitest';
import {
  applyFilters,
  calculateStats,
  countByCategory,
  countByDifficulty,
  filterByQuery,
  lookupItem,
} from '../src/collection.js';
import { exercises } from '../src/data.js';
import { DEFAULT_QUERY } from '../src/types/catalog-query.js';
import type { CatalogQuery } from '../src/types/catalog-query.js';
import { LEVELS, MUSCLE_GROUPS } from '../src/types/exercise.js';
import { findExercise } from './helpers.js';

const idsFor = (changes: Partial<CatalogQuery>): string[] =>
  applyFilters(exercises, { ...DEFAULT_QUERY, ...changes }).map((item) => item.id);

describe('filterByQuery', () => {
  it('не зважає на регістр і пробіли на краях', () => {
    const lower = filterByQuery(exercises, 'жим');
    expect(lower.length).toBeGreaterThan(0);
    expect(filterByQuery(exercises, '  ЖиМ  ')).toEqual(lower);
  });

  it('для запиту з пробілів повертає всі вправи', () => {
    expect(filterByQuery(exercises, '   ')).toEqual(exercises);
  });

  it('шукає і в описі техніки', () => {
    const found = filterByQuery(exercises, 'коліна');
    expect(found.length).toBeGreaterThan(0);
    for (const item of found) {
      expect(item.title.toLowerCase()).not.toContain('коліна');
      expect(item.description?.toLowerCase()).toContain('коліна');
    }
  });
});

describe('applyFilters', () => {
  it('поєднує групу, рівень і прапорець базових вправ', () => {
    const found = applyFilters(exercises, {
      ...DEFAULT_QUERY,
      category: 'back',
      difficulty: 'advanced',
      baseOnly: true,
    });
    expect(found.length).toBeGreaterThan(0);
    for (const item of found) {
      expect(item).toMatchObject({ category: 'back', difficulty: 'advanced', isBase: true });
    }
  });

  it.each([
    ['reps-asc', (a: string, b: string) => findExercise(a).reps <= findExercise(b).reps],
    ['reps-desc', (a: string, b: string) => findExercise(a).reps >= findExercise(b).reps],
    ['date-desc', (a: string, b: string) => findExercise(a).addedAt >= findExercise(b).addedAt],
    [
      'difficulty-asc',
      (a: string, b: string) =>
        LEVELS.indexOf(findExercise(a).difficulty) <= LEVELS.indexOf(findExercise(b).difficulty),
    ],
  ] as const)('сортує за ключем %s', (sort, isOrdered) => {
    const ids = idsFor({ sort });
    expect(ids).toHaveLength(exercises.length);
    for (const [index, id] of ids.slice(1).entries()) {
      expect(isOrdered(ids[index] ?? '', id)).toBe(true);
    }
  });

  it('сортує назви за українською абеткою', () => {
    const [first] = exercises;
    const titles = ['Ґ', 'Є', 'І', 'Г', 'Ж', 'И'];
    const items = titles.map((title) => ({ ...findExercise(first?.id ?? ''), title }));
    expect(applyFilters(items, DEFAULT_QUERY).map((item) => item.title)).toEqual([
      'Г',
      'Ґ',
      'Є',
      'Ж',
      'И',
      'І',
    ]);
  });

  it('не змінює вихідний масив', () => {
    const before = exercises.map((item) => item.id);
    idsFor({ sort: 'reps-desc' });
    expect(exercises.map((item) => item.id)).toEqual(before);
  });
});

describe('calculateStats', () => {
  it('рахує кількість, середнє, межі й доступні вправи', () => {
    const items = [
      { ...findExercise('e1'), reps: 20, available: true },
      { ...findExercise('e2'), reps: 30, available: false },
      { ...findExercise('e3'), reps: 40, available: true },
    ];
    expect(calculateStats(items)).toEqual({
      count: 3,
      average: 30,
      min: 20,
      max: 40,
      available: 2,
    });
  });

  it('для порожнього списку повертає null замість NaN і нескінченностей', () => {
    expect(calculateStats([])).toEqual({
      count: 0,
      average: null,
      min: null,
      max: null,
      available: 0,
    });
  });
});

describe('лічильники', () => {
  it('countByCategory містить усі групи, для груп без вправ - 0', () => {
    const counts = countByCategory([findExercise('e1')]);
    expect(Object.keys(counts)).toEqual([...MUSCLE_GROUPS]);
    expect(counts).toMatchObject({ legs: 1, arms: 0 });
  });

  it('countByDifficulty у сумі дає кількість вправ', () => {
    const counts = countByDifficulty(exercises);
    expect(LEVELS.reduce((sum, level) => sum + counts[level], 0)).toBe(exercises.length);
  });
});

describe('lookupItem', () => {
  it('знаходить вправу за ідентифікатором', () => {
    expect(lookupItem(exercises, 'e2')).toEqual({ status: 'found', item: findExercise('e2') });
  });

  it.each([['x9'], ['999'], [null]])('для %s повертає not-found з тим самим id', (id) => {
    expect(lookupItem(exercises, id)).toEqual({ status: 'not-found', id });
  });
});
