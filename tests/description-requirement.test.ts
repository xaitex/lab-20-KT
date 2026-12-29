import { describe, expect, it } from 'vitest';
import { describeDescriptionHint } from '../src/description-requirement.js';

describe('describeDescriptionHint', () => {
  it.each([
    ['advanced', "Обов'язкове"],
    ['beginner', "Необов'язкове"],
    [null, "Необов'язкове"],
  ] as const)('рівень %s: підказка починається зі слова %s', (level, start) => {
    expect(describeDescriptionHint(level).startsWith(start)).toBe(true);
  });
});
