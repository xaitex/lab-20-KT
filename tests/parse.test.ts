import { describe, expect, it } from 'vitest';
import { comments } from '../src/comments-data.js';
import { exercises } from '../src/data.js';
import { ParseError } from '../src/errors.js';
import {
  isComment,
  isExercise,
  isProgramLevel,
  parseList,
  parseOne,
  parsePage,
  parsePageResponse,
} from '../src/parse.js';
import { findExercise } from './helpers.js';

const sample = findExercise('e1');

describe('функції-перевірки моделі', () => {
  it('приймають усі дані проєкту', () => {
    expect(exercises.every(isExercise)).toBe(true);
    expect(comments.every(isComment)).toBe(true);
  });

  it.each([
    ["не об'єкт", 'e1'],
    ['масив', [sample]],
    ['число рядком', { ...sample, reps: '25' }],
    ['невідома група', { ...sample, category: 'juice' }],
    ['невідомий рівень', { ...sample, difficulty: 'hard' }],
    ['дата в іншому форматі', { ...sample, addedAt: '01.09.2026' }],
    ['зіпсований вкладений масив', { ...sample, programLevels: [{ level: 'x' }] }],
    ['біомеханіка не з рядків', { ...sample, biomechanics: [1] }],
  ])('isExercise відхиляє: %s', (_label, value) => {
    expect(isExercise(value)).toBe(false);
  });

  it('isProgramLevel вимагає цілі підходи й повторення', () => {
    const [level] = sample.programLevels;
    expect(isProgramLevel(level)).toBe(true);
    expect(isProgramLevel({ ...level, sets: 2.5 })).toBe(false);
  });

  it('isComment відхиляє коментар без автора', () => {
    expect(isComment({ ...comments[0], author: undefined })).toBe(false);
  });
});

describe('parseList', () => {
  it('відкидає некоректні елементи, а решту зберігає', () => {
    const text = JSON.stringify([sample, { id: 'abc' }, null, 42, { ...sample, reps: '65' }]);
    expect(parseList(text, isExercise)).toEqual([sample]);
  });

  it('для відповіді, що не є масивом, дає порожній список', () => {
    expect(parseList('{"id":"e1"}', isExercise)).toEqual([]);
  });

  it('для тексту, що не є JSON, кидає ParseError', () => {
    expect(() => parseList('<html>', isExercise)).toThrow(ParseError);
  });
});

describe('parseOne', () => {
  it('повертає вправу або кидає ParseError', () => {
    expect(parseOne(JSON.stringify(sample), isExercise)).toEqual(sample);
    expect(() => parseOne('{"id":"e1"}', isExercise)).toThrow(ParseError);
  });
});

describe('parsePageResponse', () => {
  const meta = { first: 1, next: 3, last: 3, pages: 3, items: 15 };

  it('номер сторінки - наступний після prev, некоректні вправи відкинуто', () => {
    const value = { ...meta, prev: 1, data: [sample, { ...sample, reps: '65' }] };
    expect(parsePageResponse(value, isExercise)).toEqual({
      data: [sample],
      page: 2,
      pages: 3,
      total: 15,
    });
  });

  it('prev null - перша сторінка', () => {
    expect(parsePageResponse({ ...meta, prev: null, data: [] }, isExercise)?.page).toBe(1);
  });

  it('масив замість сторінки - null, а parsePage кидає ParseError', () => {
    expect(parsePageResponse([sample], isExercise)).toBeNull();
    expect(() => parsePage(JSON.stringify([sample]), isExercise)).toThrow(ParseError);
  });
});
