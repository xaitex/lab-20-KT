import { describe, expect, it } from 'vitest';
import {
  isCategoryFilter,
  isDifficultyFilter,
  isLevel,
  isMuscleGroup,
  isSortKey,
} from '../src/guards.js';

const guards = [
  { name: 'isMuscleGroup', guard: isMuscleGroup, valid: ['legs', 'arms'], other: 'all' },
  { name: 'isLevel', guard: isLevel, valid: ['beginner', 'advanced'], other: 'all' },
  { name: 'isCategoryFilter', guard: isCategoryFilter, valid: ['all', 'chest'], other: 'juice' },
  { name: 'isDifficultyFilter', guard: isDifficultyFilter, valid: ['all', 'beginner'], other: 'x' },
  { name: 'isSortKey', guard: isSortKey, valid: ['title-asc', 'reps-desc'], other: 'price-asc' },
];

describe.each(guards)('$name', ({ guard, valid, other }) => {
  it.each(valid)('приймає %s', (value) => {
    expect(guard(value)).toBe(true);
  });

  it.each([
    ['інший регістр', valid[0]?.toUpperCase()],
    ['стороннє значення', other],
    ['порожній рядок', ''],
    ['null', null],
    ['undefined', undefined],
  ])('відхиляє: %s', (_label, value) => {
    expect(guard(value)).toBe(false);
  });
});
