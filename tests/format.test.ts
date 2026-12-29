import { describe, expect, it } from 'vitest';
import {
  buildDetailsUrl,
  categoryLabel,
  formatAverage,
  formatFavorites,
  formatFoundPage,
  formatIntensity,
  formatRange,
  formatRecord,
  formatReps,
  formatStat,
  levelLabel,
  LIFT_FORMS,
  pluralize,
  REPETITION_FORMS,
  toLocalIsoDate,
  toLocalIsoDateTime,
} from '../src/format.js';
import { LEVELS, MUSCLE_GROUPS } from '../src/types/exercise.js';

describe('pluralize', () => {
  it.each([
    [0, 'підйомів'],
    [1, 'підйом'],
    [2, 'підйоми'],
    [5, 'підйомів'],
    [11, 'підйомів'],
    [21, 'підйом'],
    [1.5, 'підйому'],
  ])('%d -> %s', (count, expected) => {
    expect(pluralize(count, LIFT_FORMS)).toBe(expected);
  });
});

describe('підписи переліків', () => {
  it('кожна група має свій підпис', () => {
    expect(MUSCLE_GROUPS.map(categoryLabel)).toEqual([
      'Ноги та сідниці',
      "Грудні м'язи",
      "М'язи спини",
      'Плечовий пояс',
      'Кор та стабілізатори',
      'Руки (біцепс і трицепс)',
    ]);
  });

  it('кожен рівень має свій підпис', () => {
    expect(LEVELS.map(levelLabel)).toEqual(['Початковий', 'Середній', 'Високий']);
  });
});

describe('форматування чисел', () => {
  it.each([
    ['обсяг і схема підходів', formatReps(25, 5), '25 підйомів (5×5)'],
    ['дробова кількість повторень з комою', formatReps(32, 5), '32 підйоми (5×6,4)'],
    ['діапазон', formatRange(8, 10, REPETITION_FORMS), '8-10 повторень'],
    ['діапазон з однакових меж', formatRange(5, 5, REPETITION_FORMS), '5 повторень'],
    ['інтенсивність', formatIntensity(65, 70), '65-70 %'],
    ['стала інтенсивність', formatIntensity(70, 70), '70 %'],
    ['власна вага', formatIntensity(0, 0), 'власна вага'],
    ['середнє з одним знаком після коми', formatAverage(31.87), '31,9'],
    ['немає даних', formatStat(null), '-'],
    ['лічильник вибраного', formatFavorites(3), 'У вибраному 3 вправи'],
    ['особистий рекорд', formatRecord(1), 'Особистий рекорд: 1 повторення'],
    [
      'кілька сторінок',
      formatFoundPage({ total: 15, page: 2, pages: 3 }),
      'Знайдено 15 вправ, сторінка 2 з 3',
    ],
    ['одна сторінка', formatFoundPage({ total: 1, page: 1, pages: 1 }), 'Знайдено 1 вправу'],
  ])('%s', (_label, actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('дати й адреси', () => {
  it('місцева дата доповнюється нулями', () => {
    const date = new Date(2026, 0, 5, 7, 3);
    expect(toLocalIsoDate(date)).toBe('2026-01-05');
    expect(toLocalIsoDateTime(date)).toBe('2026-01-05T07:03');
  });

  it('адреса сторінки деталей кодує ідентифікатор', () => {
    const base = 'https://example.com/catalog/index.html';
    expect(buildDetailsUrl('e7', base)).toBe('https://example.com/catalog/details.html?id=e7');
    expect(buildDetailsUrl('a&b', base)).toBe('https://example.com/catalog/details.html?id=a%26b');
  });
});
