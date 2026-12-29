import { describe, expect, it } from 'vitest';
import { describeParseError, formDataToItem } from '../src/form-data.js';
import { toFormData } from './helpers.js';

const VALID = {
  title: '  Жим   гантелей   лежачи  ',
  code: ' DB-777 ',
  category: 'chest',
  difficulty: 'intermediate',
  sets: '4',
  reps: '32',
  addedAt: '2026-12-01',
  description: '   ',
};

describe('formDataToItem', () => {
  it('нормалізує текст і перетворює числа; порожній опис - null, порожній прапорець - false', () => {
    expect(formDataToItem(toFormData(VALID))).toEqual({
      ok: true,
      item: {
        title: 'Жим гантелей лежачи',
        code: 'DB-777',
        category: 'chest',
        difficulty: 'intermediate',
        sets: 4,
        reps: 32,
        addedAt: '2026-12-01',
        description: null,
        isBase: false,
      },
    });
  });

  it('читає відмічений прапорець', () => {
    expect(formDataToItem(toFormData({ ...VALID, isBase: 'true' }))).toMatchObject({
      item: { isBase: true },
    });
  });

  it.each([
    ['category', 'juice'],
    ['difficulty', 'hard'],
    ['sets', ''],
    ['reps', 'багато'],
  ])('повертає назву поля з непридатним значенням: %s', (field, value) => {
    expect(formDataToItem(toFormData({ ...VALID, [field]: value }))).toEqual({ ok: false, field });
  });
});

it('describeParseError пояснює, що робити з полем', () => {
  expect(describeParseError('category')).toContain('оберіть варіант');
  expect(describeParseError('sets')).not.toBe(describeParseError('category'));
});
