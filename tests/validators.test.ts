import { describe, expect, it } from 'vitest';
import { exercises } from '../src/data.js';
import { getRules } from '../src/form-validation.js';
import type { FeedbackContext, ValidationContext } from '../src/types/validation.js';
import {
  EXERCISE_RULE_MAP,
  FEEDBACK_RULE_MAP,
  minTrimmedLength,
  normalizeText,
  validateAdvancedDescription,
  validateCodeUnique,
  validateNotInFuture,
  validateNotPastDate,
  validateRepsDivisible,
  validateTimeNotPassed,
  validateTitleUnique,
  validateWorkingHours,
} from '../src/validators.js';

const TITLE = 'Жим штанги лежачи на горизонтальній лаві (Bench Press)';

function context(overrides: Partial<ValidationContext> = {}): ValidationContext {
  return {
    items: exercises,
    currentId: null,
    today: '2026-12-11',
    values: { sets: '4', difficulty: 'beginner' },
    ...overrides,
  };
}

const feedback = (trainingDate: string): FeedbackContext => ({
  today: '2026-12-11',
  time: '18:10',
  values: { trainingDate },
});

describe('правила форми вправи: значення з помилкою', () => {
  it.each([
    ['коротка назва, доповнена пробілами', minTrimmedLength(3)('  ab  ', null), 'щонайменше 3'],
    [
      'назва-дублікат з іншим регістром і пробілами',
      validateTitleUnique(`  ${TITLE.toUpperCase()}  `, context()),
      'BP-001',
    ],
    ['код-дублікат', validateCodeUnique(' sq-001 ', context()), 'Код sq-001 уже має'],
    ['дата після сьогоднішньої', validateNotInFuture('2026-12-12', context()), 'в майбутньому'],
    ['обсяг не ділиться на підходи', validateRepsDivisible('30', context()), 'наприклад 32'],
    [
      'короткий опис для рівня «Високий»',
      validateAdvancedDescription(
        'Коротко.',
        context({ values: { sets: '4', difficulty: 'advanced' } }),
      ),
      'зараз 8',
    ],
  ])('%s', (_label, message, fragment) => {
    expect(message).toContain(fragment);
  });
});

describe('правила форми вправи: допустимі значення', () => {
  it.each([
    ['порожнє поле перевіряє атрибут required, а не правило', minTrimmedLength(3)('', null)],
    ['порожня назва', validateTitleUnique('   ', context())],
    ['власна назва під час редагування', validateTitleUnique(TITLE, context({ currentId: 'e2' }))],
    ['порожній код', validateCodeUnique('', context())],
    ['сьогоднішня дата', validateNotInFuture('2026-12-11', context())],
    ['обсяг ділиться на підходи', validateRepsDivisible('32', context())],
    [
      'підходи ще не введено',
      validateRepsDivisible('30', context({ values: { sets: '', difficulty: '' } })),
    ],
    ['короткий опис для початкового рівня', validateAdvancedDescription('Коротко.', context())],
  ])('%s', (_label, message) => {
    expect(message).toBe('');
  });
});

describe('правила форми відгуку', () => {
  it.each(['08:00', '20:30'])('час %s у межах роботи залу', (time) => {
    expect(validateWorkingHours(time)).toBe('');
  });

  it.each(['07:30', '21:00'])('час %s поза межами роботи залу', (time) => {
    expect(validateWorkingHours(time)).toContain('Зал працює з 08:00 до 21:00');
  });

  it('час, що сьогодні вже минув, відхиляється, а завтра - ні', () => {
    expect(validateTimeNotPassed('18:00', feedback('2026-12-11'))).toContain('зараз 18:10');
    expect(validateTimeNotPassed('18:00', feedback('2026-12-12'))).toBe('');
  });

  it('дата тренування - сьогодні або пізніше', () => {
    expect(validateNotPastDate('2026-12-10', feedback(''))).not.toBe('');
    expect(validateNotPastDate('2026-12-11', feedback(''))).toBe('');
  });
});

describe('набори правил', () => {
  it('знаходяться за атрибутом name, для поля без правил - порожній масив', () => {
    expect(getRules(EXERCISE_RULE_MAP, 'title')).toHaveLength(2);
    expect(getRules(FEEDBACK_RULE_MAP, 'trainingTime')).toHaveLength(2);
    expect(getRules(FEEDBACK_RULE_MAP, 'rpe')).toEqual([]);
  });
});

it('normalizeText прибирає зайві пробіли', () => {
  expect(normalizeText('  Жим   лежачи \n')).toBe('Жим лежачи');
});
